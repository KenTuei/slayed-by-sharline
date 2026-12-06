
package com.slayedbysharline.backend.catalogue.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.catalogue.domain.CuratedCombination;
import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductCategory;
import com.slayedbysharline.backend.catalogue.domain.ProductStatus;
import com.slayedbysharline.backend.catalogue.domain.ProductVariant;
import com.slayedbysharline.backend.catalogue.persistence.CuratedCombinationRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductCategoryRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;

@Component
@Order(1)
@ConditionalOnProperty(
    name = "app.catalogue.seed.enabled",
    havingValue = "true"
)
public class CatalogueDataSeeder implements ApplicationRunner {

    private final ProductCategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final CuratedCombinationRepository combinationRepository;

    public CatalogueDataSeeder(
            ProductCategoryRepository categoryRepository,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            CuratedCombinationRepository combinationRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.combinationRepository = combinationRepository;
    }

    private record ProductSeed(
            String category,
            String slug,
            String name,
            String description,
            int price,
            int cost,
            int stock
    ) {}

    private record CombinationSeed(
            String shoeSlug,
            String bagSlug,
            String title,
            String description
    ) {}

    private static final List<ProductSeed> PRODUCTS = List.of(

        // WOMEN'S SHOES — 10
        new ProductSeed("womens-shoes", "classic-black-block-heels",
            "Classic Black Block Heels", "Elegant black block heels for work, events and everyday occasions.", 3200, 1850, 25),
        new ProductSeed("womens-shoes", "nude-pointed-court-heels",
            "Nude Pointed Court Heels", "Refined pointed court heels with a versatile nude finish.", 3500, 2050, 20),
        new ProductSeed("womens-shoes", "strappy-evening-sandals",
            "Strappy Evening Sandals", "Minimal strappy sandals for dinners, celebrations and evenings out.", 2800, 1600, 24),
        new ProductSeed("womens-shoes", "tan-everyday-loafers",
            "Tan Everyday Loafers", "Comfortable loafers with a timeless everyday silhouette.", 3000, 1750, 18),
        new ProductSeed("womens-shoes", "elegant-ballet-flats",
            "Elegant Ballet Flats", "Simple ballet flats designed for effortless everyday styling.", 2200, 1250, 30),
        new ProductSeed("womens-shoes", "ankle-strap-mid-heels",
            "Ankle Strap Mid Heels", "Versatile mid heels with an adjustable ankle strap.", 3300, 1950, 16),
        new ProductSeed("womens-shoes", "chocolate-brown-mules",
            "Chocolate Brown Mules", "Easy slip-on mules in a rich chocolate brown finish.", 2900, 1650, 20),
        new ProductSeed("womens-shoes", "cream-platform-sandals",
            "Cream Platform Sandals", "Modern platform sandals with a neutral cream finish.", 3100, 1800, 22),
        new ProductSeed("womens-shoes", "burgundy-pointed-flats",
            "Burgundy Pointed Flats", "Pointed flats that add a polished touch to everyday outfits.", 2400, 1350, 18),
        new ProductSeed("womens-shoes", "minimalist-white-sneakers",
            "Minimalist White Sneakers", "Clean white sneakers for relaxed everyday styling.", 3800, 2250, 20),

        // MEN'S SHOES — 10
        new ProductSeed("mens-shoes", "classic-black-formal-shoes",
            "Classic Black Formal Shoes", "Smart black formal shoes for office and special occasions.", 4800, 2900, 20),
        new ProductSeed("mens-shoes", "brown-leather-loafers",
            "Brown Leather Loafers", "Versatile brown loafers with a clean, polished look.", 4200, 2500, 18),
        new ProductSeed("mens-shoes", "tan-casual-slip-ons",
            "Tan Casual Slip-ons", "Easy-to-wear casual slip-ons for everyday use.", 3500, 2050, 22),
        new ProductSeed("mens-shoes", "black-lace-up-oxfords",
            "Black Lace-up Oxfords", "Traditional lace-up shoes for formal and professional wear.", 5200, 3150, 15),
        new ProductSeed("mens-shoes", "suede-casual-loafers",
            "Suede Casual Loafers", "Smart-casual suede-style loafers for versatile styling.", 4500, 2700, 16),
        new ProductSeed("mens-shoes", "navy-canvas-sneakers",
            "Navy Canvas Sneakers", "Lightweight canvas sneakers for relaxed everyday wear.", 3000, 1750, 25),
        new ProductSeed("mens-shoes", "brown-buckle-formal-shoes",
            "Brown Buckle Formal Shoes", "Formal shoes with a distinctive buckle detail.", 5000, 3000, 14),
        new ProductSeed("mens-shoes", "black-casual-moccasins",
            "Black Casual Moccasins", "Comfortable moccasins for smart-casual occasions.", 3900, 2300, 20),
        new ProductSeed("mens-shoes", "two-tone-weekend-shoes",
            "Two-tone Weekend Shoes", "Relaxed weekend shoes with a contemporary two-tone finish.", 3600, 2100, 18),
        new ProductSeed("mens-shoes", "minimal-white-mens-sneakers",
            "Minimal White Sneakers", "Versatile white sneakers for everyday outfits.", 4200, 2500, 22),

        // SPORTY FOOTWEAR — 10
        new ProductSeed("sporty-footwear", "urban-running-sneakers",
            "Urban Running Sneakers", "Lightweight sporty sneakers for active days and casual wear.", 4500, 2700, 25),
        new ProductSeed("sporty-footwear", "black-training-sneakers",
            "Black Training Sneakers", "Everyday training sneakers with a versatile black finish.", 4800, 2900, 20),
        new ProductSeed("sporty-footwear", "white-platform-sneakers",
            "White Platform Sneakers", "Contemporary platform sneakers for sporty everyday styling.", 4300, 2550, 20),
        new ProductSeed("sporty-footwear", "grey-mesh-sports-shoes",
            "Grey Mesh Sports Shoes", "Breathable mesh-style sports shoes for everyday movement.", 4000, 2350, 24),
        new ProductSeed("sporty-footwear", "navy-cushioned-sneakers",
            "Navy Cushioned Sneakers", "Cushioned sneakers for comfortable everyday use.", 4600, 2750, 18),
        new ProductSeed("sporty-footwear", "black-white-casual-trainers",
            "Black and White Casual Trainers", "Classic two-tone trainers with a sporty silhouette.", 3900, 2250, 26),
        new ProductSeed("sporty-footwear", "beige-lifestyle-sneakers",
            "Beige Lifestyle Sneakers", "Neutral lifestyle sneakers designed for versatile styling.", 4400, 2600, 20),
        new ProductSeed("sporty-footwear", "colourblock-active-sneakers",
            "Colourblock Active Sneakers", "Colourblock sneakers for a confident sporty look.", 4700, 2800, 16),
        new ProductSeed("sporty-footwear", "everyday-slip-on-trainers",
            "Everyday Slip-on Trainers", "Convenient slip-on trainers for everyday activities.", 3200, 1850, 24),
        new ProductSeed("sporty-footwear", "classic-low-top-sneakers",
            "Classic Low-top Sneakers", "Low-top sneakers with a clean and timeless design.", 3800, 2200, 22),

        // HANDBAGS — 10
        new ProductSeed("handbags", "structured-black-tote",
            "Structured Black Tote", "A spacious structured tote for work and everyday essentials.", 4200, 2450, 20),
        new ProductSeed("handbags", "classic-tan-shoulder-bag",
            "Classic Tan Shoulder Bag", "A versatile shoulder bag in a warm tan finish.", 3500, 2050, 24),
        new ProductSeed("handbags", "compact-evening-clutch",
            "Compact Evening Clutch", "A compact clutch for dinners, celebrations and evening events.", 2800, 1600, 18),
        new ProductSeed("handbags", "chocolate-crossbody-bag",
            "Chocolate Crossbody Bag", "A practical crossbody bag in a rich chocolate finish.", 3300, 1900, 22),
        new ProductSeed("handbags", "cream-everyday-handbag",
            "Cream Everyday Handbag", "A neutral everyday handbag with a refined silhouette.", 3900, 2300, 18),
        new ProductSeed("handbags", "burgundy-top-handle-bag",
            "Burgundy Top Handle Bag", "A statement top-handle handbag in deep burgundy.", 4500, 2700, 14),
        new ProductSeed("handbags", "minimalist-black-crossbody",
            "Minimalist Black Crossbody", "A clean black crossbody bag for everyday convenience.", 3000, 1750, 25),
        new ProductSeed("handbags", "soft-taupe-hobo-bag",
            "Soft Taupe Hobo Bag", "A relaxed hobo bag in a versatile taupe shade.", 3800, 2200, 18),
        new ProductSeed("handbags", "woven-neutral-handbag",
            "Woven Neutral Handbag", "A textured neutral handbag for a distinctive everyday look.", 4100, 2400, 15),
        new ProductSeed("handbags", "everyday-brown-satchel",
            "Everyday Brown Satchel", "A practical satchel in a classic brown finish.", 4000, 2350, 20)
    );

    private static final List<CombinationSeed> COMBINATIONS = List.of(
        new CombinationSeed("classic-black-block-heels", "structured-black-tote",
            "The Everyday Classic", "Black heels paired with a structured black tote."),
        new CombinationSeed("nude-pointed-court-heels", "classic-tan-shoulder-bag",
            "Soft Neutrals", "Nude court heels with a versatile tan shoulder bag."),
        new CombinationSeed("strappy-evening-sandals", "compact-evening-clutch",
            "Evening Edit", "Strappy evening sandals paired with a compact clutch."),
        new CombinationSeed("brown-leather-loafers", "everyday-brown-satchel",
            "The Modern Gentleman", "Brown loafers paired with a practical brown satchel."),
        new CombinationSeed("classic-black-formal-shoes", "structured-black-tote",
            "Office Ready", "Classic formal footwear paired with a structured everyday bag."),
        new CombinationSeed("white-platform-sneakers", "minimalist-black-crossbody",
            "Off-duty Style", "White platform sneakers with a minimalist crossbody."),
        new CombinationSeed("urban-running-sneakers", "soft-taupe-hobo-bag",
            "Weekend Movement", "Sporty sneakers paired with a relaxed taupe handbag."),
        new CombinationSeed("tan-everyday-loafers", "cream-everyday-handbag",
            "Neutral Essentials", "Tan loafers and a cream handbag for effortless styling."),
        new CombinationSeed("beige-lifestyle-sneakers", "woven-neutral-handbag",
            "The Neutral Pairing", "Beige lifestyle sneakers with a woven neutral handbag."),
        new CombinationSeed("black-lace-up-oxfords", "burgundy-top-handle-bag",
            "Polished Contrast", "Black formal shoes paired with a burgundy top-handle bag.")
    );

    @Override
    @Transactional
    public void run(ApplicationArguments args) {

        Map<String, ProductCategory> categories =
            categoryRepository.findAllByActiveTrueOrderByDisplayOrderAsc()
                .stream()
                .collect(Collectors.toMap(ProductCategory::getSlug, Function.identity()));

        for (String requiredCategory : List.of(
                "womens-shoes", "mens-shoes", "sporty-footwear", "handbags")) {
            if (!categories.containsKey(requiredCategory)) {
                throw new IllegalStateException(
                    "Required active category is missing: " + requiredCategory);
            }
        }

        Map<String, Product> products =
            productRepository.findAll()
                .stream()
                .collect(Collectors.toMap(Product::getSlug, Function.identity()));

        int productsCreated = 0;
        int variantsCreated = 0;

        for (ProductSeed seed : PRODUCTS) {

            Product product = products.get(seed.slug());

            if (product == null) {
                product = new Product(
                    categories.get(seed.category()),
                    seed.slug(),
                    seed.name(),
                    seed.description(),
                    ProductStatus.ACTIVE
                );

                product = productRepository.save(product);
                products.put(seed.slug(), product);
                productsCreated++;
            }

            String[] values = seed.category().equals("handbags")
                ? new String[] {"Black", "Tan", "Brown", "Cream", "Taupe"}
                : seed.category().equals("mens-shoes")
                    ? new String[] {"40", "41", "42", "43", "44"}
                    : new String[] {"36", "37", "38", "39", "40"};

            for (String value : values) {
                String sku = "SBS-" + seed.slug().toUpperCase().replace("-", "")
                    + "-" + value.toUpperCase();

                if (variantRepository.existsBySku(sku)) {
                    continue;
                }

                boolean handbag = seed.category().equals("handbags");

                ProductVariant variant = new ProductVariant(
                    product,
                    sku,
                    handbag ? null : value,
                    handbag ? value : "As listed",
                    BigDecimal.valueOf(seed.price()),
                    Math.max(1, seed.stock() / 5),
                    false
                );

                variant.updateUnitCostKes(BigDecimal.valueOf(seed.cost()));
                variantRepository.save(variant);
                variantsCreated++;
            }
        }

        int combinationsCreated = 0;

        for (int i = 0; i < COMBINATIONS.size(); i++) {
            CombinationSeed seed = COMBINATIONS.get(i);

            Product shoe = products.get(seed.shoeSlug());
            Product bag = products.get(seed.bagSlug());

            if (shoe == null || bag == null) {
                throw new IllegalStateException(
                    "Cannot create combination: " + seed.title());
            }

            boolean alreadyExists = combinationRepository.findAll()
                .stream()
                .anyMatch(existing ->
                    existing.getShoeProduct().getId().equals(shoe.getId())
                    && existing.getHandbagProduct().getId().equals(bag.getId())
                );

            if (alreadyExists) {
                continue;
            }

            combinationRepository.save(new CuratedCombination(
                shoe,
                bag,
                seed.title(),
                seed.description(),
                i + 1
            ));

            combinationsCreated++;
        }

        System.out.println("==========================================");
        System.out.println("SLAYED BY SHARLINE CATALOGUE SEED COMPLETE");
        System.out.println("New products: " + productsCreated);
        System.out.println("New variants: " + variantsCreated);
        System.out.println("New combinations: " + combinationsCreated);
        System.out.println("Products in seed catalogue: " + PRODUCTS.size());
        System.out.println("Curated combinations defined: " + COMBINATIONS.size());
        System.out.println("==========================================");
    }
}
