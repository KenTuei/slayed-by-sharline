package com.slayedbysharline.backend.orders.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import com.slayedbysharline.backend.auth.domain.*;
import com.slayedbysharline.backend.auth.persistence.UserAccountRepository;
import com.slayedbysharline.backend.cart.persistence.CustomerCartRepository;
import com.slayedbysharline.backend.catalogue.persistence.ProductVariantRepository;
import com.slayedbysharline.backend.orders.api.PlaceOrderRequest;
import com.slayedbysharline.backend.orders.persistence.CustomerOrderRepository;

class CustomerOrderRequirementsTest {
 private UserAccountRepository accounts; private CustomerCartRepository carts; private CustomerOrderRepository orders; private ProductVariantRepository variants; private CustomerOrderService service; private UUID customerId;
 @BeforeEach void setup(){accounts=mock(UserAccountRepository.class);carts=mock(CustomerCartRepository.class);orders=mock(CustomerOrderRepository.class);variants=mock(ProductVariantRepository.class);service=new CustomerOrderService(carts,orders,variants,accounts);customerId=UUID.randomUUID();}
 private UserAccount customer(boolean verified,String phone){UserAccount a=new UserAccount("Customer","c@example.test","hash",UserRole.CUSTOMER);org.springframework.test.util.ReflectionTestUtils.setField(a,"id",customerId);if(verified)a.verifyEmail();a.setPhoneNumber(phone);return a;}
 private void assertBlocked(UserAccount account,String code){when(accounts.findById(customerId)).thenReturn(Optional.of(account));OrderPlacementRequirementException ex=assertThrows(OrderPlacementRequirementException.class,()->service.placeOrder(customerId,new PlaceOrderRequest("Customer","c@example.test","+254700000000","Road","Area","Landmark")));assertEquals(code,ex.getCode());verifyNoInteractions(carts,orders,variants);}
 @Test void unverifiedEmailBlocksBeforeAnyCartOrStockAccess(){assertBlocked(customer(false,"+254712345678"),"EMAIL_UNVERIFIED");}
 @Test void missingPhoneBlocksBeforeAnyCartOrStockAccess(){assertBlocked(customer(true,null),"PHONE_MISSING");}
 @Test void invalidPhoneBlocksBeforeAnyCartOrStockAccess(){assertBlocked(customer(true,"0712345678"),"PHONE_INVALID");}
 @Test void verifiedEmailAndCanonicalKenyanPhonePassRequirementGate(){when(accounts.findById(customerId)).thenReturn(Optional.of(customer(true,"+254712345678")));when(carts.findByCustomerIdForUpdate(customerId)).thenReturn(Optional.empty());assertThrows(ResponseStatusException.class,()->service.placeOrder(customerId,new PlaceOrderRequest("Customer","c@example.test","+254700000000","Road","Area","Landmark")));verify(carts).findByCustomerIdForUpdate(customerId);verifyNoInteractions(orders,variants);}
}
