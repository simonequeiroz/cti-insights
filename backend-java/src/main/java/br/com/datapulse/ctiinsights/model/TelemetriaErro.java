package br.com.datapulse.ctiinsights.model;

import java.time.Instant;

// Execução com falha: planilha recusada (ERRO_SCHEMA) ou ETL sem confirmação (ERRO_ETL)
public final class TelemetriaErro extends Telemetria {
    public TelemetriaErro(long id, String tipoOperacao, String nomeArquivo, Instant dataHora, String status,
                          Integer linhasLidas, String mensagem, String enviadoPor, Integer linhasImportadas) {
        super(id, tipoOperacao, nomeArquivo, dataHora, status, linhasLidas, mensagem, enviadoPor, linhasImportadas);
    }

    // Reaproveita o resumo da classe mãe e acrescenta o motivo da falha
    @Override public String resumo() {
        String motivo = getMensagem() == null || getMensagem().isBlank() ? "sem detalhe" : getMensagem();
        return super.resumo() + " — " + motivo;
    }
}
