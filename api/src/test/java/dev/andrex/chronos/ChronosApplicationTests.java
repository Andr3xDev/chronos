package dev.andrex.chronos;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = { "spring.mongodb.username=test", "spring.mongodb.password=test" })
class ChronosApplicationTests {

	@Test
	void contextLoads() {
	}

}
