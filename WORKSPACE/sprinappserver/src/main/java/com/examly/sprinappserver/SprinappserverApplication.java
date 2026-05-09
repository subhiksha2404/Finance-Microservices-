package com.examly.sprinappserver;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;
import org.springframework.context.annotation.Bean;

import com.netflix.discovery.AbstractDiscoveryClientOptionalArgs;

@SpringBootApplication
@EnableEurekaServer
public class SprinappserverApplication {

	public static void main(String[] args) {
		SpringApplication.run(SprinappserverApplication.class, args);
	}

	@Bean
	public AbstractDiscoveryClientOptionalArgs discoveryClientOptionalArgs() {
		return new AbstractDiscoveryClientOptionalArgs() {
		};
	}

}
