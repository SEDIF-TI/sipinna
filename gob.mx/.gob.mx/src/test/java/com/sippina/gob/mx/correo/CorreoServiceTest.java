package com.sippina.gob.mx.correo;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.javamail.JavaMailSender;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.mock;

/** Sin servidor SMTP el sistema debe seguir funcionando: el correo se escribe en el log. */
class CorreoServiceTest {

    @Test
    @SuppressWarnings("unchecked")
    void sinSmtpNoFallaYSeReportaComoNoConfigurado() {
        ObjectProvider<JavaMailSender> sinCliente = mock(ObjectProvider.class); // getIfAvailable() -> null
        CorreoService correo = new CorreoService(sinCliente, "");

        assertThat(correo.configurado()).isFalse();
        assertThatCode(() -> correo.recuperacionPassword("a@b.com", "ana", "http://x/restablecer?token=t", 15))
                .doesNotThrowAnyException();
        assertThatCode(() -> correo.bienvenida("a@b.com", "ana", "USUARIO", "Secretaría de Prueba",
                "http://x/restablecer-password?token=t", 48, "http://x"))
                .doesNotThrowAnyException();
    }
}
