package br.com.datapulse.ctiinsights.exception;

import org.springframework.http.HttpStatus;

public class ClienteDuplicadoException extends ErrosApi.Failure {
    public ClienteDuplicadoException(HttpStatus status, String mensagem) {
        super(status, mensagem, "CLIENTE_DUPLICADO");
    }
}
