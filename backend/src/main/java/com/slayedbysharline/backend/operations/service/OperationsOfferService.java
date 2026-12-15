package com.slayedbysharline.backend.operations.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.operations.api.OperationsOfferRequest;
import com.slayedbysharline.backend.operations.domain.OperationsOffer;
import com.slayedbysharline.backend.operations.persistence.OperationsOfferRepository;
import com.slayedbysharline.backend.operations.domain.OperationsOfferEvent;
import com.slayedbysharline.backend.operations.persistence.OperationsOfferEventRepository;

@Service
public class OperationsOfferService {
 private final OperationsOfferRepository offers;
 private final ProductRepository products;
 private final ProductVariantRepository variants;
 private final UserAccountRepository users;
 private final OperationsOfferEventRepository events;
 public OperationsOfferService(OperationsOfferRepository offers, ProductRepository products, ProductVariantRepository variants, UserAccountRepository users, OperationsOfferEventRepository events) { this.offers=offers;this.products=products;this.variants=variants;this.users=users;this.events=events; }
 public record OfferView(UUID id,String name,String discountType,BigDecimal discountValue,UUID productId,String productName,UUID variantId,String sku,Instant startsAt,Instant endsAt,boolean active,String state,String createdBy,Instant createdAt) {}
 public record OfferEventView(UUID id,String offerName,String productName,String sku,String action,String staffName,Instant changedAt){}
 public record PriceQuote(BigDecimal originalPriceKes, BigDecimal sellingPriceKes, boolean onOffer, Long revalidateAfterMs) {}
 @Transactional(readOnly=true) public List<OfferEventView> history(){return events.findTop100ByOrderByChangedAtDesc().stream().map(e->new OfferEventView(e.getId(),e.getOffer().getName(),e.getOffer().getProduct().getName(),e.getOffer().getVariant()==null?null:e.getOffer().getVariant().getSku(),e.getAction(),e.getActor().getEmail(),e.getChangedAt())).toList();}
 @Transactional(readOnly=true) public List<OfferView> list(){return offers.findAllByOrderByCreatedAtDesc().stream().map(this::view).toList();}
 @Transactional public OfferView create(UUID actorId,OperationsOfferRequest r){
  if(!r.endsAt().isAfter(r.startsAt()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"End time must be after start time.");
  if("PERCENT".equals(r.discountType())&&r.discountValue().compareTo(BigDecimal.valueOf(100))>=0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Percentage discount must be below 100%.");
  Product p;ProductVariant v=null;
  if(r.variantId()!=null){v=variants.findById(r.variantId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Variant not found."));p=products.findByIdForUpdate(v.getProduct().getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found."));if(r.productId()!=null&&!r.productId().equals(p.getId()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Variant does not belong to selected product.");}
  else p=products.findByIdForUpdate(r.productId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found."));
  if("FIXED".equals(r.discountType())){BigDecimal price=v==null?variants.findAllByProduct_IdAndActiveTrueOrderBySkuAsc(p.getId()).stream().map(ProductVariant::getPriceKes).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO):v.getPriceKes();if(r.discountValue().compareTo(price)>=0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Discount must be less than the selling price.");}
  Product target=p;ProductVariant targetVariant=v;
  boolean overlap=offers.findAllByOrderByCreatedAtDesc().stream().anyMatch(existing->existing.isActive()&&sameTarget(target,targetVariant,existing)&&r.startsAt().isBefore(existing.getEndsAt())&&existing.getStartsAt().isBefore(r.endsAt()));
  if(overlap)throw new ResponseStatusException(HttpStatus.CONFLICT,"An active offer already overlaps this period for the selected target.");
  var actor=users.findById(actorId).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Staff account not found."));
  var saved=offers.save(new OperationsOffer(r.name().trim(),r.discountType(),r.discountValue(),p,v,r.startsAt(),r.endsAt(),actor));events.save(new OperationsOfferEvent(saved,"CREATED",actor));return view(saved);
 }
 @Transactional public OfferView setActive(UUID id,boolean active,UUID actorId){var o=offers.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Offer not found."));products.findByIdForUpdate(o.getProduct().getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Product not found."));if(active&&!o.getEndsAt().isAfter(Instant.now()))throw new ResponseStatusException(HttpStatus.CONFLICT,"An expired offer cannot be activated.");if(active){boolean conflict=offers.findAllByOrderByCreatedAtDesc().stream().filter(x->!x.getId().equals(id)&&x.isActive()).anyMatch(x->sameTarget(o.getProduct(),o.getVariant(),x)&&x.getStartsAt().isBefore(o.getEndsAt())&&o.getStartsAt().isBefore(x.getEndsAt()));if(conflict)throw new ResponseStatusException(HttpStatus.CONFLICT,"This offer overlaps another active promotion.");}if(o.isActive()!=active){var actor=users.findById(actorId).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Staff account not found."));o.setActive(active);events.save(new OperationsOfferEvent(o,active?"ACTIVATED":"DEACTIVATED",actor));}return view(o);}
 private boolean sameTarget(Product product,ProductVariant variant,OperationsOffer other){if(!Objects.equals(product.getId(),other.getProduct().getId()))return false;return variant==null||other.getVariant()==null||Objects.equals(variant.getId(),other.getVariant().getId());}
 private OfferView view(OperationsOffer o){Instant now=Instant.now();String state=!o.getEndsAt().isAfter(now)?"EXPIRED":o.getStartsAt().isAfter(now)?"SCHEDULED":o.isActive()?"ACTIVE":"INACTIVE";return new OfferView(o.getId(),o.getName(),o.getDiscountType(),o.getDiscountValue(),o.getProduct()==null?null:o.getProduct().getId(),o.getProduct()==null?null:o.getProduct().getName(),o.getVariant()==null?null:o.getVariant().getId(),o.getVariant()==null?null:o.getVariant().getSku(),o.getStartsAt(),o.getEndsAt(),o.isActive(),state,o.getCreatedBy().getEmail(),o.getCreatedAt());}
 @Transactional(readOnly=true) public Map<UUID, PriceQuote> priceQuotes(Collection<ProductVariant> targetVariants, Instant now) {
  if (targetVariants.isEmpty()) return Map.of();
  var productIds = targetVariants.stream().map(v -> v.getProduct().getId()).distinct().toList();
  var relevantOffers = offers.findActiveRelevant(productIds, now);
  Map<UUID, PriceQuote> result = new HashMap<>();
  for (var variant : targetVariants) {
   var matching = relevantOffers.stream().filter(OperationsOffer::isActive).filter(o -> o.getEndsAt().isAfter(now)).filter(o -> o.getProduct().getId().equals(variant.getProduct().getId()) && (o.getVariant() == null || o.getVariant().getId().equals(variant.getId()))).toList();
   var current = matching.stream().filter(o -> !o.getStartsAt().isAfter(now) && o.getEndsAt().isAfter(now)).findFirst().orElse(null);
   Instant nextBoundary = matching.stream().map(o -> o.getStartsAt().isAfter(now) ? o.getStartsAt() : o.getEndsAt()).filter(t -> t.isAfter(now)).min(Instant::compareTo).orElse(null);
   BigDecimal selling = current == null ? variant.getPriceKes() : calculateDiscountedPrice(variant, current);
   Long refreshAfter = nextBoundary == null ? null : Math.max(1L, Duration.between(now, nextBoundary).toMillis());
   result.put(variant.getId(), new PriceQuote(variant.getPriceKes(), selling, current != null, refreshAfter));
  }
  return Map.copyOf(result);
 }
 @Transactional(readOnly=true) public BigDecimal discountedPrice(ProductVariant variant,Instant now){var offer=offers.findApplicable(variant.getId(),variant.getProduct().getId(),now).stream().findFirst().orElse(null);return offer==null?variant.getPriceKes():calculateDiscountedPrice(variant,offer);}
 private BigDecimal calculateDiscountedPrice(ProductVariant variant, OperationsOffer offer) {
  BigDecimal amount="PERCENT".equals(offer.getDiscountType())?variant.getPriceKes().multiply(offer.getDiscountValue()).divide(BigDecimal.valueOf(100),2,RoundingMode.HALF_UP):offer.getDiscountValue();
  return variant.getPriceKes().subtract(amount).max(new BigDecimal("0.01"));
 }
}
