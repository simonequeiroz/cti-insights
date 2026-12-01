package br.com.datapulse.ctiinsights.exception;

import org.springframework.http.HttpStatus;

public class ColunaObrigatoriaException extends ErrosApi.Failure {
    public ColunaObrigatoriaException(String mensagem) {
        super(HttpStatus.BAD_REQUEST, mensagem, "COLUNA_OBRIGATORIA");
    }
}
