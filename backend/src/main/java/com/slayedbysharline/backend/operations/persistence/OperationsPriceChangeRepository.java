package com.slayedbysharline.backend.operations.persistence;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import com.slayedbysharline.backend.operations.domain.OperationsPriceChange;
public interface OperationsPriceChangeRepository extends JpaRepository<OperationsPriceChange,UUID> { List<OperationsPriceChange> findTop100ByOrderByChangedAtDesc(); }
