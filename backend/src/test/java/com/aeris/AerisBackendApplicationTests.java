package com.aeris;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "aeris.jwt.secret=a-test-only-secret-that-is-at-least-32-bytes")
class AerisBackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
