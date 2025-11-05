package com.zosh.service;

import com.zosh.payload.dto.KeycloakRole;
import com.zosh.payload.dto.KeycloakUserDTO;
import com.zosh.payload.dto.KeycloakUserinfo;
import com.zosh.payload.request.Credential;
import com.zosh.payload.request.SignupDto;
import com.zosh.payload.request.UserRequest;
import com.zosh.payload.response.TokenResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class KeycloakUserService {

    private static final String KEYCLOAK_BASE_URL="http://localhost:8080";

    private static final String KEYCLOAK_ADMIN_API = KEYCLOAK_BASE_URL+"/admin/realms/master/users";

    private static final String TOKEN_URL = KEYCLOAK_BASE_URL+"/realms/master/protocol/openid-connect/token";
    private static final String CLIENT_ID = "salon-booking-client"; // Replace with your client ID
    private static final String CLIENT_SECRET = "OJnM2xZuXpBqmVFSOYryxRBt97PKwinj"; // Replace with your actual client secret from Keycloak
    private static final String GRANT_TYPE = "password";
    private static final String scope = "openid email profile"; // Adjust grant type if necessary
    private static final String username = "admin@gmail.com";
    private static final String password = "admin";
    private static  final String clientId = "b3d8d6a2-ff53-48f4-be05-a37154cb181b";

    private final RestTemplate restTemplate;


    public void createUser(SignupDto signupDto) throws Exception {

        // Try to get admin token - for admin operations, use client_credentials grant type
        String ACCESS_TOKEN;
        try {
            System.out.println("Attempting to get admin token with password grant...");
            System.out.println("Keycloak URL: " + TOKEN_URL);
            System.out.println("Client ID: " + CLIENT_ID);
            ACCESS_TOKEN = getAdminAccessToken(
                    username,
                    password,
                    GRANT_TYPE,
                    null).getAccessToken();
            System.out.println("Successfully obtained token with password grant");
        } catch (Exception e) {
            // If password grant fails, try client_credentials grant type
            System.err.println("Password grant failed: " + e.getMessage());
            System.err.println("Attempting client_credentials grant...");
            try {
                ACCESS_TOKEN = getAdminAccessTokenWithClientCredentials();
                System.out.println("Successfully obtained token with client_credentials grant");
            } catch (Exception e2) {
                System.err.println("Client credentials grant also failed: " + e2.getMessage());
                throw new Exception("Failed to authenticate with Keycloak. Please verify: " +
                        "1. Keycloak is running on http://localhost:8080, " +
                        "2. Admin user exists (username: " + username + "), " +
                        "3. Client credentials are correct (client_id: " + CLIENT_ID + "), " +
                        "4. Client has 'Direct Access Grants' enabled for password grant, " +
                        "5. Client has 'Service accounts roles' enabled for client_credentials grant. " +
                        "Original error: " + e.getMessage());
            }
        }

        System.out.println("access token: " + ACCESS_TOKEN);

        Credential credential = new Credential();
        credential.setTemporary(false);
        credential.setType("password");
        credential.setValue(signupDto.getPassword());

        UserRequest userRequest=new UserRequest();
        userRequest.setEmail(signupDto.getEmail());
        userRequest.setEnabled(true);
        userRequest.setUsername(signupDto.getUsername());
        userRequest.getCredentials().add(credential);



        RestTemplate restTemplate = new RestTemplate();

        // Set headers
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(ACCESS_TOKEN);

        // Create HTTP entity
        HttpEntity<UserRequest> requestEntity = new HttpEntity<>(userRequest, headers);


        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    KEYCLOAK_ADMIN_API,
                    HttpMethod.POST,
                    requestEntity,
                    String.class
            );
            System.out.println("User created successfully!");
            KeycloakUserDTO user=fetchFirstUserByUsername(
                    signupDto.getUsername(),
                    ACCESS_TOKEN
            );
            KeycloakRole role=getRoleByName(
                    clientId,
                    ACCESS_TOKEN,
                    signupDto.getRole().toString()
            );
            List<KeycloakRole> roles=new ArrayList<>();
            roles.add(role);
            assignRoleToUser(
                    user.getId(),
                    clientId,
                    roles,
                    ACCESS_TOKEN
            );

        } catch (Exception e) {
            // Handle HTTP 4xx errors
            System.err.println("Client error: " + e.getMessage());
            throw new Exception(e.getMessage());

        }


    }

    /**
     * Get admin access token using client_credentials grant type
     */
    private String getAdminAccessTokenWithClientCredentials() throws Exception {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> requestBody = new LinkedMultiValueMap<>();
        requestBody.add("client_id", CLIENT_ID);
        requestBody.add("client_secret", CLIENT_SECRET);
        requestBody.add("grant_type", "client_credentials");

        HttpEntity<MultiValueMap<String, String>> requestEntity =
                new HttpEntity<>(requestBody, headers);

        try {
            System.out.println("Requesting token with client_credentials grant...");
            ResponseEntity<TokenResponse> response = restTemplate.exchange(
                    TOKEN_URL,
                    HttpMethod.POST,
                    requestEntity,
                    TokenResponse.class
            );
            return response.getBody().getAccessToken();
        } catch (org.springframework.web.client.HttpClientErrorException e) {
            System.err.println("Client credentials grant failed with status: " + e.getStatusCode());
            System.err.println("Response body: " + e.getResponseBodyAsString());
            throw new Exception("Failed to get admin access token with client_credentials: " + 
                    e.getStatusCode() + " - " + e.getResponseBodyAsString());
        } catch (Exception e) {
            System.err.println("Client credentials grant failed: " + e.getMessage());
            e.printStackTrace();
            throw new Exception("Failed to get admin access token with client_credentials: " + e.getMessage());
        }
    }

    public TokenResponse getAdminAccessToken(String username,
                                             String password,
                                             String grantType,
                                             String refreshToken) throws Exception {


        // Set headers
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);


        MultiValueMap<String, String> requestBody = new LinkedMultiValueMap<>();
        requestBody.add("client_id", CLIENT_ID);
        requestBody.add("client_secret", CLIENT_SECRET);
        requestBody.add("grant_type", grantType);
        
        // Only add username/password for password grant type
        if ("password".equals(grantType)) {
            requestBody.add("username", username);
            requestBody.add("password", password);
            requestBody.add("scope", scope);
        }
        
        if (refreshToken != null && !refreshToken.isEmpty()) {
            requestBody.add("refresh_token", refreshToken);
        }

        // Create HTTP entity
        HttpEntity<MultiValueMap<String, String>> requestEntity =
                new HttpEntity<>(requestBody, headers);

        // Send POST request


        try {

            ResponseEntity<TokenResponse> response = restTemplate.exchange(
                    TOKEN_URL,
                    HttpMethod.POST,
                    requestEntity,
                    TokenResponse.class
            );
            return response.getBody();
        } catch (org.springframework.web.client.HttpClientErrorException e) {
            System.err.println("Keycloak authentication error: " + e.getStatusCode());
            System.err.println("Response body: " + e.getResponseBodyAsString());
            System.err.println("Error details: " + e.getMessage());
            throw new Exception("Failed to authenticate with Keycloak: " + e.getStatusCode() + " - " + e.getResponseBodyAsString());
        } catch (Exception e) {
            System.err.println("Client error: " + e.getMessage());
            e.printStackTrace();
            throw new Exception("Failed to get admin access token: " + e.getMessage());
        }

    }

    public KeycloakRole getRoleByName(String clientId, String token,String role) throws Exception {


        // Endpoint URL
        String url=KEYCLOAK_BASE_URL+"/admin/realms/master/clients/{clientId}/roles/{role}";
        // Create headers
        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Bearer " + token);
        headers.set("Accept", "application/json");

        // Create the HTTP entity
        HttpEntity<Void> requestEntity = new HttpEntity<>(headers);

        try {

            ResponseEntity<KeycloakRole> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    requestEntity,
                    KeycloakRole.class,
                    clientId,
                    role
            );
            return response.getBody();
        } catch (Exception e) {

            System.err.println("Client error: " + e.getMessage());
            throw new Exception(e.getMessage());

        }
    }

    public KeycloakUserDTO fetchFirstUserByUsername(String username,String token) throws Exception {
        String url = KEYCLOAK_BASE_URL+"/admin/realms/master/users?username=" + username;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);

        // Create an HttpEntity with the headers
        HttpEntity<String> entity = new HttpEntity<>(headers);

        try {
            // Send the GET request
            ResponseEntity<KeycloakUserDTO[]> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    entity,
                    KeycloakUserDTO[].class
            );

            // Extract and return the first user object
            KeycloakUserDTO[] users = response.getBody();
            if (users != null && users.length > 0) {
                return users[0]; // Return the first user
            } else {
                throw new Exception("No users found for username: " + username);
            }

        } catch (Exception e) {

            throw new Exception("Failed to fetch user details: " + e.getMessage());
        }
    }


    public void assignRoleToUser(String userId,
                                 String clientId,
                                 List<KeycloakRole> roles,
                                 String token) throws Exception {
        String url = KEYCLOAK_BASE_URL+"/admin/realms/master/users/" + userId +
                "/role-mappings/clients/" + clientId;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);


        HttpEntity<List<KeycloakRole>> entity = new HttpEntity<>(roles, headers);

        try {

            ResponseEntity<String> response = restTemplate.exchange(
                    url,
                    HttpMethod.POST,
                    entity,
                    String.class
            );


            response.getStatusCode();

        } catch (Exception e) {

            throw new Exception("Failed to assign roles: " + e.getMessage());
        }
    }

    public KeycloakUserinfo fetchUserProfileByJwt(String token) throws Exception {
        System.out.println("keycloak profile token "+ token);
        String url = KEYCLOAK_BASE_URL+"/realms/master/protocol/openid-connect/userinfo";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.add("Authorization",  token);


        // Create an HttpEntity with the headers
        HttpEntity<String> entity = new HttpEntity<>(headers);

        try {
            // Send the GET request
            ResponseEntity<KeycloakUserinfo> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    entity,
                    KeycloakUserinfo.class
            );

            // Extract and return the first user object
            return response.getBody();

        } catch (Exception e) {
            System.out.println("Failed to fetch user details: " + e.getMessage());
            throw new Exception("Failed to fetch user details: " + e.getMessage());
        }
    }


}
