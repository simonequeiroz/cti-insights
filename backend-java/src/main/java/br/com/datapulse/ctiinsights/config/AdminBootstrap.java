package br.com.datapulse.ctiinsights.config;

import br.com.datapulse.ctiinsights.service.UsuarioService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// Cria o primeiro administrador (dados do .env) quando o sistema ainda não tem nenhum
@Configuration
public class AdminBootstrap {
    @Bean
    ApplicationRunner adminInitializer(UsuarioService accounts, @Value("${cti.admin.nome}") String name,
                                       @Value("${cti.admin.email}") String email,
                                       @Value("${cti.admin.senha}") String password) {
        return args -> accounts.bootstrap(name, email, password);
    }
}
