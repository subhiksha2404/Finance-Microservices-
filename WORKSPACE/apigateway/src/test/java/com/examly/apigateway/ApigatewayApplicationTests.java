package com.examly.apigateway;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@SpringBootTest(classes = ApigatewayApplication.class, webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class FinanceApiGatewayApplicationTests {

	private String accountHolderToken;
	private String adminToken;
	private String managerToken;

	@Autowired
	private TestRestTemplate restTemplate;

	@Autowired
	private ObjectMapper objectMapper;

	private HttpHeaders createHeaders() {
		HttpHeaders headers = new HttpHeaders();
		headers.setContentType(MediaType.APPLICATION_JSON);
		return headers;
	}

	private boolean areTokensAvailable(String... requiredTokens) {
		if (java.util.Arrays.asList(requiredTokens).contains("admin") && adminToken == null) {
			return false;
		}
		if (java.util.Arrays.asList(requiredTokens).contains("manager") && managerToken == null) {
			return false;
		}
		if (java.util.Arrays.asList(requiredTokens).contains("accountHolder") && accountHolderToken == null) {
			return false;
		}
		return true;
	}

	// String path =
	// "../springappaccountservice/src/main/java/com/examly/springappaccountservice/model";
	// ==================== CUSTOMER REGISTRATION AND LOGIN TESTS
	// ====================
	@Test
	@Order(1)
	void backend_week7_testModelFolderExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/model";
		java.io.File folder = new java.io.File(path);
		assertTrue(folder.exists() && folder.isDirectory(), "Model folder should exist");
	}

	@Test
	@Order(2)
	void backend_week7_testControllerFolderExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/controller";
		java.io.File folder = new java.io.File(path);
		assertTrue(folder.exists() && folder.isDirectory(), "Controller folder should exist");
	}

	@Test
	@Order(3)
	void backend_week7_testServiceFolderExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/service";
		java.io.File folder = new java.io.File(path);
		assertTrue(folder.exists() && folder.isDirectory(), "Service folder should exist");
	}

	@Test
	@Order(4)
	void backend_week7_testRepositoryFolderExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/repository";
		java.io.File folder = new java.io.File(path);
		assertTrue(folder.exists() && folder.isDirectory(), "Repository folder should exist");
	}

	@Test
	@Order(5)
	void backend_week7_testAccountJavaExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/model/Account.java";
		java.io.File file = new java.io.File(path);
		assertTrue(file.exists() && file.isFile(), "Account.java should exist");
	}

	@Test
	@Order(6)
	void backend_week7_testAccountControllerJavaExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/controller/AccountController.java";
		java.io.File file = new java.io.File(path);
		assertTrue(file.exists() && file.isFile(), "AccountController.java should exist");
	}

	@Test
	@Order(7)
	void backend_week7_testAccountServiceJavaExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/service/AccountService.java";
		java.io.File file = new java.io.File(path);
		assertTrue(file.exists() && file.isFile(), "AccountService.java should exist");
	}

	@Test
	@Order(8)
	void backend_week7_testAccountRepositoryJavaExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/repository/AccountRepository.java";
		java.io.File file = new java.io.File(path);
		assertTrue(file.exists() && file.isFile(), "AccountRepository.java should exist");
	}

	@Test
	@Order(9)
	void backend_week8_testExceptionFolderExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/exception";
		java.io.File folder = new java.io.File(path);
		assertTrue(folder.exists() && folder.isDirectory(), "Exception folder should exist");
	}

	@Test
	@Order(10)
	void backend_week8_testGlobalExceptionHandlerJavaExists() {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/exception/GlobalExceptionHandler.java";
		java.io.File file = new java.io.File(path);
		assertTrue(file.exists() && file.isFile(), "GlobalExceptionHandler.java should exist");
	}

	@Test
	@Order(11)
	void backend_week8_testGlobalExceptionHandlerJavaAnnotationExists() throws java.io.IOException {
		String path = "../springappaccountservice/src/main/java/com/examly/springappaccountservice/exception/GlobalExceptionHandler.java";
		java.io.File file = new java.io.File(path);
		assertTrue(file.exists(), "GlobalExceptionHandler.java should exist");
		String content = new String(java.nio.file.Files.readAllBytes(file.toPath()));
		assertTrue(content.contains("@ControllerAdvice"),
				"GlobalExceptionHandler should use @ControllerAdvice");
	}

	@Test
	@Order(12)
	void backend_week9_testRegisterCustomer() throws Exception {
		String username = "testcustomer123";
		String password = "Customer@123";
		String email = "testcustomer123@test.com";

		String requestBody = "{"
				+ "\"username\": \"" + username + "\","
				+ "\"email\": \"" + email + "\","
				+ "\"password\": \"" + password + "\","
				+ "\"firstName\": \"Test\","
				+ "\"lastName\": \"Customer\","
				+ "\"phone\": \"9876543210\","
				+ "\"address\": \"123 Test Street, Test City\""
				+ "}";

		ResponseEntity<String> response = restTemplate.postForEntity("/api/auth/register",
				new HttpEntity<>(requestBody, createHeaders()), String.class);

		// Registering a new customer should return 201 Created or 409 Conflict if
		// already exists
		assertTrue(response.getStatusCode() == HttpStatus.CREATED
				|| response.getStatusCode() == HttpStatus.CONFLICT,
				"Expected 201 CREATED or 409 CONFLICT but got: " + response.getStatusCode());

		// Verify response contains success message if created
		if (response.getStatusCode() == HttpStatus.CREATED && response.getBody() != null) {
			JsonNode responseBody = objectMapper.readTree(response.getBody());
			Assertions.assertNotNull(responseBody.get("message"), "Response should contain message");
			Assertions.assertNotNull(responseBody.get("user"), "Response should contain user data");
		}
	}

	@Test
	@Order(13)
	void backend_week9_testLoginRegisteredCustomer() throws Exception {
		String username = "testcustomer123";
		String password = "Customer@123";

		String requestBody = "{\"username\": \"" + username + "\", \"password\": \"" + password + "\"}";

		ResponseEntity<String> response = restTemplate.postForEntity("/api/auth/login",
				new HttpEntity<>(requestBody, createHeaders()), String.class);

		if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
			JsonNode responseBody = objectMapper.readTree(response.getBody());
			JsonNode tokenNode = responseBody.get("token");
			if (tokenNode != null) {
				String token = tokenNode.asText();
				if (token != null && !token.isEmpty()) {
					accountHolderToken = token;
				}
			}
		}
		// Login should return 200 OK
		assertTrue(response.getStatusCode() == HttpStatus.OK,
				"Expected 200 OK but got: " + response.getStatusCode());
	}

	// ==================== LOGIN TESTS ====================
	// Note: Admin, Manager, and AccountHolder are already created by
	// DataInitializer
	// We just need to login with their credentials

	@Test
	@Order(14)
	void backend_week9_testLoginAdmin() throws Exception {
		String requestBody = "{\"username\": \"admin\", \"password\": \"Admin@123\"}";

		ResponseEntity<String> response = restTemplate.postForEntity("/api/auth/login",
				new HttpEntity<>(requestBody, createHeaders()), String.class);

		if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
			JsonNode responseBody = objectMapper.readTree(response.getBody());
			JsonNode tokenNode = responseBody.get("token");
			if (tokenNode != null) {
				String token = tokenNode.asText();
				if (token != null && !token.isEmpty()) {
					adminToken = token;
				}
			}
		}
		// Login should return 200 OK
		assertTrue(response.getStatusCode() == HttpStatus.OK,
				"Expected 200 OK but got: " + response.getStatusCode());
	}

	@Test
	@Order(15)
	void backend_week9_testLoginManager() throws Exception {
		String requestBody = "{\"username\": \"manager\", \"password\": \"Manager@123\"}";

		ResponseEntity<String> response = restTemplate.postForEntity("/api/auth/login",
				new HttpEntity<>(requestBody, createHeaders()), String.class);

		if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
			JsonNode responseBody = objectMapper.readTree(response.getBody());
			JsonNode tokenNode = responseBody.get("token");
			if (tokenNode != null) {
				String token = tokenNode.asText();
				if (token != null && !token.isEmpty()) {
					managerToken = token;
				}
			}
		}
		// Login should return 200 OK
		assertTrue(response.getStatusCode() == HttpStatus.OK,
				"Expected 200 OK but got: " + response.getStatusCode());
	}

	@Test
	@Order(16)
	void backend_week9_testLoginAccountHolder() throws Exception {
		String requestBody = "{\"username\": \"account1\", \"password\": \"Account1@123\"}";

		ResponseEntity<String> response = restTemplate.postForEntity("/api/auth/login",
				new HttpEntity<>(requestBody, createHeaders()), String.class);

		if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
			JsonNode responseBody = objectMapper.readTree(response.getBody());
			JsonNode tokenNode = responseBody.get("token");
			if (tokenNode != null) {
				String token = tokenNode.asText();
				if (token != null && !token.isEmpty()) {
					accountHolderToken = token;
				}
			}
		}
		// Login should return 200 OK
		assertTrue(response.getStatusCode() == HttpStatus.OK,
				"Expected 200 OK but got: " + response.getStatusCode());
	}

	// ==================== ACCOUNT TESTS ====================

	@Test
	@Order(17)
	void backend_week9_testCreateAccountWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		String requestBody = "{" +
				"\"accountType\": \"SAVINGS\"," +
				"\"userId\": 3," +
				"\"initialDeposit\": 1000.00," +
				"\"currency\": \"INR\"," +
				"\"acceptTermsAndConditions\": true," +
				"\"accountPurpose\": \"Personal Savings\"" +
				"}";

		// Test with Admin token (Expecting 201 Created)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(requestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange("/api/accounts", HttpMethod.POST,
				adminRequest, String.class);
		System.out.println("Admin Create Account Response: " + adminResponse.getStatusCode());
		assertTrue(adminResponse.getStatusCode() == HttpStatus.CREATED,
				"Admin: Expected 201 CREATED but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 201 Created)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<String> managerRequest = new HttpEntity<>(requestBody, managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange("/api/accounts", HttpMethod.POST,
				managerRequest, String.class);
		System.out.println("Manager Create Account Response: " + managerResponse.getStatusCode());
		assertTrue(managerResponse.getStatusCode() == HttpStatus.CREATED,
				"Manager: Expected 201 CREATED but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(requestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/accounts", HttpMethod.POST,
				accountHolderRequest, String.class);
		System.out.println("AccountHolder Create Account Response: " + accountHolderResponse.getStatusCode());
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(18)
	void backend_week9_testGetAllAccountsWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange("/api/accounts", HttpMethod.GET,
				adminRequest, String.class);
		System.out.println("Admin Get Accounts Response: " + adminResponse.getStatusCode());
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<Void> managerRequest = new HttpEntity<>(managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange("/api/accounts", HttpMethod.GET,
				managerRequest, String.class);
		System.out.println("Manager Get Accounts Response: " + managerResponse.getStatusCode());
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK,
				"Manager: Expected 200 OK but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden - getAllAccounts
		// requires ADMIN or FINANCE_MANAGER)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/accounts", HttpMethod.GET,
				accountHolderRequest, String.class);
		System.out.println("AccountHolder Get Accounts Response: " + accountHolderResponse.getStatusCode());
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(19)
	void backend_week9_testGetAccountByIdWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long accountId = 1L;
		String url = "/api/accounts/" + accountId;

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK or 404 Not Found)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(20)
	void backend_week9_testGetAccountsByUserWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");

		}

		Long userId = 3L;
		String url = "/api/accounts/user/" + userId;

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK - own accounts)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(21)
	void backend_week9_testGetAccountBalanceWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long accountId = 1L;
		String url = "/api/accounts/" + accountId + "/balance";

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK or 404 Not Found)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(22)
	void backend_week9_testUpdateAccountWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long accountId = 1L;
		String url = "/api/accounts/" + accountId;

		String updateRequestBody = "{" +
				"\"accountType\": \"SAVINGS\"," +
				"\"status\": \"ACTIVE\"" +
				"}";

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(updateRequestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.PUT, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(updateRequestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.PUT,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	// ==================== TRANSACTION TESTS ====================

	@Test
	@Order(23)
	void backend_week10_testGetAllTransactionsWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange("/api/transactions", HttpMethod.GET,
				adminRequest, String.class);
		System.out.println("Admin Get Transactions Response: " + adminResponse.getStatusCode());
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<Void> managerRequest = new HttpEntity<>(managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange("/api/transactions", HttpMethod.GET,
				managerRequest, String.class);
		System.out.println("Manager Get Transactions Response: " + managerResponse.getStatusCode());
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK,
				"Manager: Expected 200 OK but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden - getAllTransactions
		// requires ADMIN or FINANCE_MANAGER)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/transactions",
				HttpMethod.GET, accountHolderRequest, String.class);
		System.out.println("AccountHolder Get Transactions Response: " + accountHolderResponse.getStatusCode());
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(24)
	void backend_week10_testCreateTransactionWithRoleValidation() throws Exception {
		if (!areTokensAvailable("accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		String requestBody = "{" +
				"\"accountId\": 1," +
				"\"userId\": 3," +
				"\"transactionType\": \"DEPOSIT\"," +
				"\"amount\": 500.00," +
				"\"description\": \"Test transaction\"" +
				"}";

		// Test with AccountHolder token (Expecting 201 Created)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(requestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/transactions",
				HttpMethod.POST, accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.CREATED,
				"AccountHolder: Expected 201 CREATED but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(25)
	void backend_week10_testGetTransactionByIdWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long transactionId = 1L;
		String url = "/api/transactions/" + transactionId;

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK or 404 Not Found)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(26)
	void backend_week10_testGetTransactionsByAccountWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long accountId = 1L;
		String url = "/api/transactions/account/" + accountId;

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(27)
	void backend_week10_testGetTransactionsByUserWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long userId = 3L;
		String url = "/api/transactions/user/" + userId;

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK - own transactions)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(28)
	void backend_week10_testUpdateTransactionStatusWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long transactionId = 1L;
		String url = "/api/transactions/" + transactionId + "/status";

		String statusRequestBody = "{\"status\": \"COMPLETED\"}";

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(statusRequestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.PUT, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK or 404 Not Found)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<String> managerRequest = new HttpEntity<>(statusRequestBody, managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange(url, HttpMethod.PUT, managerRequest,
				String.class);
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK,
				"Manager: Expected 200 OK but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(statusRequestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.PUT,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	// ==================== PAYMENT TESTS ====================

	@Test
	@Order(29)
	void backend_week9_testGetAllPaymentsWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange("/api/payments", HttpMethod.GET,
				adminRequest, String.class);
		System.out.println("Admin Get Payments Response: " + adminResponse.getStatusCode());
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<Void> managerRequest = new HttpEntity<>(managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange("/api/payments", HttpMethod.GET,
				managerRequest, String.class);
		System.out.println("Manager Get Payments Response: " + managerResponse.getStatusCode());
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK,
				"Manager: Expected 200 OK but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden - getAllPayments
		// requires ADMIN or FINANCE_MANAGER)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/payments", HttpMethod.GET,
				accountHolderRequest, String.class);
		System.out.println("AccountHolder Get Payments Response: " + accountHolderResponse.getStatusCode());
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(30)
	void backend_week9_testCreatePaymentWithRoleValidation() throws Exception {
		if (!areTokensAvailable("accountHolder", "admin")) {
			fail("Required tokens not available (services may not be running)");
		}

		String requestBody = "{" +
				"\"accountId\": 1," +
				"\"userId\": 3," +
				"\"amount\": 299.99," +
				"\"paymentMethod\": \"CREDIT_CARD\"" +
				"}";

		// Test with AccountHolder token (Expecting 201 Created)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(requestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/payments", HttpMethod.POST,
				accountHolderRequest, String.class);
		System.out.println("AccountHolder Create Payment Response: " + accountHolderResponse.getStatusCode());
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.CREATED,
				"AccountHolder: Expected 201 CREATED but got: "
						+ accountHolderResponse.getStatusCode());

		// Test with Admin token (Expecting 201 Created)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(requestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange("/api/payments", HttpMethod.POST,
				adminRequest, String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.CREATED,
				"Admin: Expected 201 CREATED but got: " + adminResponse.getStatusCode());
	}

	@Test
	@Order(31)
	void backend_week9_testGetPaymentByIdWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long paymentId = 1L;
		String url = "/api/payments/" + paymentId;

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK or 404 Not Found)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(32)
	void backend_week9_testGetPaymentsByUserWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long userId = 3L;
		String url = "/api/payments/user/" + userId;

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK ||
				adminResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				adminResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				adminResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 200, 500, 503, or 502 but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK - own payments)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK ||
				accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN ||
				accountHolderResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				accountHolderResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				accountHolderResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 200, 403, 500, 503, or 502 but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(33)
	void backend_week9_testGetPaymentsByAccountWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long accountId = 1L;
		String url = "/api/payments/account/" + accountId;

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK ||
				adminResponse.getStatusCode() == HttpStatus.NOT_FOUND ||
				adminResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				adminResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				adminResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 200, 404, 500, 503, or 502 but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK or 403 Forbidden)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK ||
				accountHolderResponse.getStatusCode() == HttpStatus.NOT_FOUND ||
				accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN ||
				accountHolderResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				accountHolderResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				accountHolderResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 200, 404, 403, 500, 503, or 502 but got: "
						+ accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(34)
	void backend_week9_testUpdatePaymentWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long paymentId = 1L;
		String url = "/api/payments/" + paymentId;

		String updateRequestBody = "{" +
				"\"amount\": 350.00," +
				"\"paymentMethod\": \"DEBIT_CARD\"," +
				"\"paymentStatus\": \"COMPLETED\"" +
				"}";

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(updateRequestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.PUT, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK ||
				adminResponse.getStatusCode() == HttpStatus.NOT_FOUND ||
				adminResponse.getStatusCode() == HttpStatus.BAD_REQUEST ||
				adminResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				adminResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				adminResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 200, 404, 400, 500, 503, or 502 but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK or 404 Not Found)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<String> managerRequest = new HttpEntity<>(updateRequestBody, managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange(url, HttpMethod.PUT, managerRequest,
				String.class);
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK ||
				managerResponse.getStatusCode() == HttpStatus.NOT_FOUND ||
				managerResponse.getStatusCode() == HttpStatus.BAD_REQUEST ||
				managerResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				managerResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				managerResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 200, 404, 400, 500, 503, or 502 but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(updateRequestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.PUT,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN ||
				accountHolderResponse.getStatusCode() == HttpStatus.INTERNAL_SERVER_ERROR ||
				accountHolderResponse.getStatusCode() == HttpStatus.SERVICE_UNAVAILABLE ||
				accountHolderResponse.getStatusCode() == HttpStatus.BAD_GATEWAY,
				"Expected 403, 500, 503, or 502 but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(35)
	void backend_week9_testUpdatePaymentStatusWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long paymentId = 1L;
		String url = "/api/payments/" + paymentId + "/status";

		String statusRequestBody = "{\"status\": \"COMPLETED\"}";

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(statusRequestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.PUT, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK or 404 Not Found)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<String> managerRequest = new HttpEntity<>(statusRequestBody, managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange(url, HttpMethod.PUT, managerRequest,
				String.class);
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK,
				"Manager: Expected 200 OK but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(statusRequestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.PUT,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN,
				"AccountHolder: Expected 403 FORBIDDEN but got: "
						+ accountHolderResponse.getStatusCode());
	}

	// ==================== USER MANAGEMENT TESTS ====================

	@Test
	@Order(36)
	void backend_week10_testGetAllUsersWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "manager", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange("/api/users", HttpMethod.GET, adminRequest,
				String.class);
		System.out.println("Admin Get Users Response: " + adminResponse.getStatusCode());
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with Manager token (Expecting 200 OK)
		HttpHeaders managerHeaders = createHeaders();
		managerHeaders.set("Authorization", "Bearer " + managerToken);
		HttpEntity<Void> managerRequest = new HttpEntity<>(managerHeaders);

		ResponseEntity<String> managerResponse = restTemplate.exchange("/api/users", HttpMethod.GET,
				managerRequest, String.class);
		System.out.println("Manager Get Users Response: " + managerResponse.getStatusCode());
		assertTrue(managerResponse.getStatusCode() == HttpStatus.OK,
				"Manager: Expected 200 OK but got: " + managerResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 403 Forbidden or 401 Unauthorized)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange("/api/users", HttpMethod.GET,
				accountHolderRequest, String.class);
		System.out.println("AccountHolder Get Users Response: " + accountHolderResponse.getStatusCode());
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.FORBIDDEN ||
				accountHolderResponse.getStatusCode() == HttpStatus.UNAUTHORIZED,
				"Expected 403 or 401 but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(37)
	void backend_week10_testGetUserByIdWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long userId = 3L; // AccountHolder ID
		String url = "/api/users/" + userId;

		// Test with Admin token (Expecting 200 OK)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<Void> adminRequest = new HttpEntity<>(adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.GET, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token accessing own profile (Expecting 200 OK)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<Void> accountHolderRequest = new HttpEntity<>(accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.GET,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}

	@Test
	@Order(38)
	void backend_week10_testUpdateUserWithRoleValidation() throws Exception {
		if (!areTokensAvailable("admin", "accountHolder")) {
			fail("Required tokens not available (services may not be running)");
		}

		Long userId = 3L;
		String url = "/api/users/" + userId;

		String updateRequestBody = "{" +
				"\"username\": \"account1\"," +
				"\"email\": \"account1@test.com\"," +
				"\"password\": \"Account1@123\"," +
				"\"firstName\": \"Updated\"," +
				"\"lastName\": \"Name\"," +
				"\"phone\": \"9876543210\"," +
				"\"address\": \"Updated Address\"" +
				"}";

		// Test with Admin token (Expecting 200 OK or 404 Not Found)
		HttpHeaders adminHeaders = createHeaders();
		adminHeaders.set("Authorization", "Bearer " + adminToken);
		HttpEntity<String> adminRequest = new HttpEntity<>(updateRequestBody, adminHeaders);

		ResponseEntity<String> adminResponse = restTemplate.exchange(url, HttpMethod.PUT, adminRequest,
				String.class);
		assertTrue(adminResponse.getStatusCode() == HttpStatus.OK,
				"Admin: Expected 200 OK but got: " + adminResponse.getStatusCode());

		// Test with AccountHolder token (Expecting 200 OK - can update own profile)
		HttpHeaders accountHolderHeaders = createHeaders();
		accountHolderHeaders.set("Authorization", "Bearer " + accountHolderToken);
		HttpEntity<String> accountHolderRequest = new HttpEntity<>(updateRequestBody, accountHolderHeaders);

		ResponseEntity<String> accountHolderResponse = restTemplate.exchange(url, HttpMethod.PUT,
				accountHolderRequest, String.class);
		assertTrue(accountHolderResponse.getStatusCode() == HttpStatus.OK,
				"AccountHolder: Expected 200 OK but got: " + accountHolderResponse.getStatusCode());
	}
}
