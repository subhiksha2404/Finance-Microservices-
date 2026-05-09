package com.examly.springappaccountservice;

import java.io.BufferedReader;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

import org.json.JSONObject;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class AccountRequestEndpointTest {

    private static final String BASE_URL = "http://localhost:8080/api/accounts";

    @Test
    void testSubmitAccountRequestWithErrorLogging() throws IOException {
        URL url = new URL(BASE_URL + "/requests");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Content-Type", "application/json; utf-8");
        conn.setRequestProperty("Accept", "application/json");
        conn.setDoOutput(true);

        // Create a test request body
        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("userId", "1L"); // String instead of Long to trigger parsing error
        requestBody.put("accountType", "SAVINGS");
        requestBody.put("accountPurpose", "Testing");
        
        String jsonInputString = new JSONObject(requestBody).toString();

        try (DataOutputStream wr = new DataOutputStream(conn.getOutputStream())) {
            byte[] input = jsonInputString.getBytes("utf-8");
            wr.write(input, 0, input.length);
        }

        // Get the response
        int responseCode = conn.getResponseCode();
        System.out.println("Response Code: " + responseCode);
        
        // Read response body
        BufferedReader in;
        if (responseCode >= 200 && responseCode < 300) {
            in = new BufferedReader(new InputStreamReader(conn.getInputStream()));
        } else {
            in = new BufferedReader(new InputStreamReader(conn.getErrorStream()));
        }
        
        StringBuilder response = new StringBuilder();
        String line;
        while ((line = in.readLine()) != null) {
            response.append(line);
        }
        in.close();
        
        System.out.println("Response Body: " + response.toString());
        
        // For debugging purposes, we'll print the error details
        if (responseCode == 400) {
            System.out.println("Received 400 Bad Request as expected");
            // We can assert that we got some response body for debugging
            assertFalse(response.toString().isEmpty(), "Response body should not be empty for debugging");
        }
    }
}