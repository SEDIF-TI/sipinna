package com.sippina.gob.mx.correo;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.scheduling.annotation.EnableAsync;

import java.util.Properties;

/**
 * Arma el cliente de correo SOLO si el .env trae MAIL_HOST.
 * Sin MAIL_HOST el sistema funciona igual y los correos se escriben en el log (modo desarrollo).
 *
 * Variables del .env: MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM, MAIL_STARTTLS.
 * @EnableAsync: el correo se manda en segundo plano para no hacer esperar la respuesta.
 */
@Configuration
@EnableAsync
public class CorreoConfig {

    /** Solo existe si MAIL_HOST trae algo; si no, CorreoService recibe "nada" y usa el log. */
    @Bean
    @ConditionalOnExpression("!'${app.correo.host:}'.isBlank()")
    JavaMailSender clienteCorreo(@Value("${app.correo.host:}") String host,
                                           @Value("${app.correo.port:587}") int port,
                                           @Value("${app.correo.usuario:}") String usuario,
                                           @Value("${app.correo.password:}") String password,
                                           @Value("${app.correo.starttls:true}") boolean starttls) {
        JavaMailSenderImpl cliente = new JavaMailSenderImpl();
        cliente.setHost(host.trim());
        cliente.setPort(port);
        cliente.setDefaultEncoding("UTF-8");
        if (!usuario.isBlank()) {
            cliente.setUsername(usuario);
            cliente.setPassword(password);
        }
        Properties p = cliente.getJavaMailProperties();
        p.put("mail.smtp.auth", String.valueOf(!usuario.isBlank()));
        p.put("mail.smtp.starttls.enable", String.valueOf(starttls));
        p.put("mail.smtp.starttls.required", String.valueOf(starttls));
        // Que un servidor lento no deje colgado el hilo para siempre
        p.put("mail.smtp.connectiontimeout", "10000");
        p.put("mail.smtp.timeout", "10000");
        p.put("mail.smtp.writetimeout", "10000");
        return cliente;
    }
}
