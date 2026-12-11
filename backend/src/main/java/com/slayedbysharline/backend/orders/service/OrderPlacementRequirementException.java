package com.slayedbysharline.backend.orders.service;

public class OrderPlacementRequirementException extends RuntimeException {
	private final String code;
	public OrderPlacementRequirementException(String code,String message){super(message);this.code=code;}
	public String getCode(){return code;}
}
