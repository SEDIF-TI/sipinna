package com.sippina.gob.mx.correo;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

/**
 * Envía los correos del sistema.
 *
 * - Con servidor SMTP configurado: manda el correo (texto y HTML) en segundo plano.
 * - Sin servidor: lo escribe en el log, para poder probar en desarrollo.
 *
 * Si el envío falla se registra el error y NO se avisa al usuario: así la respuesta de
 * "olvidé mi contraseña" es siempre la misma y no revela qué correos existen.
 */
@Slf4j
@Service
public class CorreoService {

    private final JavaMailSender cliente; // null = sin SMTP
    private final String remitente;

    public CorreoService(ObjectProvider<JavaMailSender> clienteCorreo,
                         @Value("${app.correo.remitente:}") String remitente) {
        this.cliente = clienteCorreo.getIfAvailable();
        this.remitente = remitente;
    }

    public boolean configurado() {
        return cliente != null;
    }

    @Async
    public void recuperacionPassword(String para, String nombre, String enlace, long minutos) {
        String asunto = "SIPINNA · Restablecer tu contraseña";
        String texto = "Hola " + nombre + ",\n\n"
                + "Recibimos una solicitud para restablecer tu contraseña de SIPINNA.\n"
                + "Abre este enlace (vale " + minutos + " minutos y solo se puede usar una vez):\n\n"
                + enlace + "\n\n"
                + "Si no lo pediste, ignora este mensaje: tu contraseña no cambia.\n";
        String html = "<p>Hola " + HtmlUtils.htmlEscape(nombre) + ",</p>"
                + "<p>Recibimos una solicitud para restablecer tu contraseña de <b>SIPINNA</b>.</p>"
                + "<p><a href=\"" + HtmlUtils.htmlEscape(enlace) + "\" style=\"background:#8B1E3F;color:#fff;"
                + "padding:10px 18px;border-radius:6px;text-decoration:none\">Restablecer contraseña</a></p>"
                + "<p style=\"color:#555\">El enlace vale " + minutos + " minutos y solo se puede usar una vez.<br>"
                + "Si no lo pediste, ignora este mensaje: tu contraseña no cambia.</p>";
        enviar(para, asunto, texto, html);
    }

    /**
     * Cuenta nueva: dice con qué usuario entra, a qué dependencia pertenece y le da un enlace para que
     * ponga SU contraseña (así el administrador no tiene que entregársela por otro medio).
     */
    @Async
    public void bienvenida(String para, String usuario, String rol, String dependencia,
                           String enlace, long horas, String urlSistema) {
        String asunto = "SIPINNA · Tu cuenta fue creada";
        String queHace = "USUARIO".equals(rol)
                ? "capturar la información de " + dependencia
                : "revisar, dar seguimiento y administrar el sistema";
        String texto = "Hola,\n\n"
                + "Se creó tu cuenta en SIPINNA para " + queHace + ".\n"
                + "Tu usuario es: " + usuario + "\n\n"
                + "Define tu contraseña con este enlace (vale " + horas + " horas y solo se puede usar una vez):\n\n"
                + enlace + "\n\n"
                + "Después entra en " + urlSistema + " con tu usuario o tu correo.\n";
        String html = "<p>Hola,</p>"
                + "<p>Se creó tu cuenta en <b>SIPINNA</b> para " + HtmlUtils.htmlEscape(queHace) + ".</p>"
                + "<p>Tu usuario es: <b>" + HtmlUtils.htmlEscape(usuario) + "</b></p>"
                + "<p><a href=\"" + HtmlUtils.htmlEscape(enlace) + "\" style=\"background:#8B1E3F;color:#fff;"
                + "padding:10px 18px;border-radius:6px;text-decoration:none\">Definir mi contraseña</a></p>"
                + "<p style=\"color:#555\">El enlace vale " + horas + " horas y solo se puede usar una vez.<br>"
                + "Después entra en " + HtmlUtils.htmlEscape(urlSistema) + " con tu usuario o tu correo.</p>";
        enviar(para, asunto, texto, html);
    }

    private void enviar(String para, String asunto, String texto, String html) {
        if (cliente == null) {
            log.info("[CORREO · SIN SMTP] Para: {} | Asunto: {}\n{}", para, asunto, texto);
            return;
        }
        try {
            MimeMessage mensaje = cliente.createMimeMessage();
            MimeMessageHelper ayuda = new MimeMessageHelper(mensaje, true, "UTF-8");
            if (!remitente.isBlank()) {
                ayuda.setFrom(remitente);
            }
            ayuda.setTo(para);
            ayuda.setSubject(asunto);
            ayuda.setText(texto, html); // el cliente de correo elige: texto plano o HTML
            cliente.send(mensaje);
            log.info("Correo enviado a {} ({})", para, asunto);
        } catch (MailException | MessagingException e) {
            log.error("No se pudo enviar el correo a {} ({}): {}", para, asunto, e.getMessage());
        }
    }
}
