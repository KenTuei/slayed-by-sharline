package com.slayedbysharline.backend.auth.service;
public class VerificationCooldownException extends RuntimeException { public VerificationCooldownException() { super("Please wait before requesting another verification email."); } }
