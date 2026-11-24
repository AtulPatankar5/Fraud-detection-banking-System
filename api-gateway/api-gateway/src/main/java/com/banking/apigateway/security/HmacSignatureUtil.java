package com.banking.apigateway.security;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

public final class HmacSignatureUtil {

    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private HmacSignatureUtil() {
    }

    /**
     * Generates SHA-256 hash of request body.
     */
    public static String generatePayloadHash(byte[] payload) {

        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(payload);

            return HexFormat.of().formatHex(hash);

        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(
                    "SHA-256 algorithm unavailable", ex);
        }
    }

    /**
     * Generates HMAC-SHA256 signature.
     */
    public static String generateSignature(
            String method,
            String path,
            String timestamp,
            String nonce,
            String payloadHash,
            String secret) {

        try {
            String canonicalRequest =
                    method.toUpperCase() + "\n" +
                            path + "\n" +
                            timestamp + "\n" +
                            nonce + "\n" +
                            payloadHash;

            Mac mac = Mac.getInstance(HMAC_ALGORITHM);

            SecretKeySpec secretKey =
                    new SecretKeySpec(
                            secret.getBytes(StandardCharsets.UTF_8),
                            HMAC_ALGORITHM
                    );

            mac.init(secretKey);

            byte[] signature = mac.doFinal(
                    canonicalRequest.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(signature);

        } catch (Exception ex) {
            throw new IllegalStateException(
                    "Unable to generate HMAC signature", ex);
        }
    }

    /**
     * Constant-time signature comparison.
     */
    public static boolean verifySignature(
            String expectedSignature,
            String actualSignature) {

        if (expectedSignature == null || actualSignature == null) {
            return false;
        }

        try {
            byte[] expected = HexFormat.of().parseHex(expectedSignature);
            byte[] actual = HexFormat.of().parseHex(actualSignature);

            return MessageDigest.isEqual(expected, actual);

        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
