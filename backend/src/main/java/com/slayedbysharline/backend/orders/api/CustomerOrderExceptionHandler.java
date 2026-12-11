package com.slayedbysharline.backend.orders.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import com.slayedbysharline.backend.orders.service.OrderPlacementRequirementException;

@RestControllerAdvice(assignableTypes=CustomerOrderController.class)
public class CustomerOrderExceptionHandler {
	@ExceptionHandler(OrderPlacementRequirementException.class)
	public ResponseEntity<OrderRequirementError> handleRequirement(OrderPlacementRequirementException exception){return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new OrderRequirementError(exception.getCode(),exception.getMessage()));}
	public record OrderRequirementError(String code,String message){}
}
