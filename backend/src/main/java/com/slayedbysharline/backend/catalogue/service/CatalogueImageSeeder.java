package com.slayedbysharline.backend.catalogue.service;

import java.util.List;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.slayedbysharline.backend.catalogue.domain.Product;
import com.slayedbysharline.backend.catalogue.domain.ProductImage;
import com.slayedbysharline.backend.catalogue.persistence.ProductImageRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductRepository;

/** Adds illustrative, replaceable stock photography to products that have no gallery yet. */
@Component
@Order(2)
@ConditionalOnProperty(name = "app.catalogue.seed.images.enabled", havingValue = "true", matchIfMissing = true)
public class CatalogueImageSeeder implements ApplicationRunner {

    public static final String STOCK_ALT_PREFIX = "Representative stock photo:";

    private record SeedPhoto(String url, String description) {}

    private static final List<SeedPhoto> WOMENS_SHOES = List.of(
        new SeedPhoto("https://images.unsplash.com/photo-1593777039023-a0b771b9c104?auto=format&fit=crop&w=1000&q=85", "Elegant heeled shoes"),
        new SeedPhoto("https://images.unsplash.com/photo-1678784973559-43fb10550343?auto=format&fit=crop&w=1000&q=85", "Gold loafers"),
        new SeedPhoto("https://images.unsplash.com/photo-1734834753289-ba743a04f069?auto=format&fit=crop&w=1000&q=85", "Black high heels"),
        new SeedPhoto("https://images.unsplash.com/photo-1596703263926-eb0762ee17e4?auto=format&fit=crop&w=1000&q=85", "Black heeled shoes")
    );
    private static final List<SeedPhoto> MENS_SHOES = List.of(
        new SeedPhoto("https://images.unsplash.com/photo-1649503376979-25d9ce7df3ea?auto=format&fit=crop&w=1000&q=85", "Dark leather dress shoes"),
        new SeedPhoto("https://images.unsplash.com/photo-1678784973559-43fb10550343?auto=format&fit=crop&w=1000&q=85", "Leather loafers"),
        new SeedPhoto("https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1000&q=85", "Casual sneakers")
    );
    private static final List<SeedPhoto> SPORTY_FOOTWEAR = List.of(
        new SeedPhoto("https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=1000&q=85", "White and orange athletic shoes"),
        new SeedPhoto("https://images.unsplash.com/photo-1711548244653-72219aa9ac27?auto=format&fit=crop&w=1000&q=85", "Lifestyle footwear"),
        new SeedPhoto("https://images.unsplash.com/photo-1727403306309-352c1b135949?auto=format&fit=crop&w=1000&q=85", "Casual shoes")
    );
    private static final List<SeedPhoto> HANDBAGS = List.of(
        new SeedPhoto("https://images.unsplash.com/photo-1596552639068-99bd471b579c?auto=format&fit=crop&w=1000&q=85", "Brown handbag with flowers"),
        new SeedPhoto("https://images.unsplash.com/photo-1711548244653-72219aa9ac27?auto=format&fit=crop&w=1000&q=85", "Brown leather handbag"),
        new SeedPhoto("https://images.unsplash.com/photo-1618274181513-c5b7e595a2e7?auto=format&fit=crop&w=1000&q=85", "Brown handbag on a table"),
        new SeedPhoto("https://images.unsplash.com/photo-1683921470299-b8f0f3331657?auto=format&fit=crop&w=1000&q=85", "Gray handbag")
    );

    private final ProductRepository products;
    private final ProductImageRepository images;

    public CatalogueImageSeeder(ProductRepository products, ProductImageRepository images) {
        this.products = products;
        this.images = images;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        int added = 0;
        for (Product product : products.findAll()) {
            if (!images.findAllByProduct_IdOrderByDisplayOrderAsc(product.getId()).isEmpty()) continue;
            List<SeedPhoto> photos = photosFor(product.getCategory().getSlug());
            if (photos.isEmpty()) continue;

            SeedPhoto photo = photos.get(Math.floorMod(product.getSlug().hashCode(), photos.size()));
            images.save(new ProductImage(product, photo.url(),
                STOCK_ALT_PREFIX + " " + photo.description() + ". Replace with a photo of the exact product.", 0));
            added++;
        }
        System.out.println("Illustrative catalogue stock photos added: " + added);
    }

    private List<SeedPhoto> photosFor(String category) {
        return switch (category) {
            case "womens-shoes" -> WOMENS_SHOES;
            case "mens-shoes" -> MENS_SHOES;
            case "sporty-footwear" -> SPORTY_FOOTWEAR;
            case "handbags" -> HANDBAGS;
            default -> List.of();
        };
    }
}
