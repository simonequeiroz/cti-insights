package br.com.datapulse.ctiinsights.model;

import java.time.Instant;

// Registro de cada execução (importação ou alteração na carteira). É a classe
// mãe de TelemetriaSucesso e TelemetriaErro: as filhas reaproveitam evento,
// status e data (herança) e acrescentam o próprio detalhe ao resumo()
// chamando super.resumo() (polimorfismo).
public class Telemetria extends Entidade {
    private final String tipoOperacao, nomeArquivo, status, mensagem, enviadoPor;
    private final Instant dataHora;
    private final Integer linhasLidas, linhasImportadas;
    public Telemetria(long id, String tipoOperacao, String nomeArquivo, Instant dataHora, String status,
                      Integer linhasLidas, String mensagem, String enviadoPor, Integer linhasImportadas) {
        super(id);
        this.tipoOperacao = tipoOperacao;
        this.nomeArquivo = nomeArquivo;
        this.dataHora = dataHora;
        this.status = status;
        this.linhasLidas = linhasLidas;
        this.mensagem = mensagem;
        this.enviadoPor = enviadoPor;
        this.linhasImportadas = linhasImportadas;
    }
    public String getTipoOperacao() { return tipoOperacao; }
    public String getNomeArquivo() { return nomeArquivo; }
    public Instant getDataHora() { return dataHora; }
    public String getStatus() { return status; }
    public Integer getLinhasLidas() { return linhasLidas; }
    public String getMensagem() { return mensagem; }
    public String getEnviadoPor() { return enviadoPor; }
    public Integer getLinhasImportadas() { return linhasImportadas; }
    @Override public String resumo() { return tipoOperacao + " — " + status; }

    // Cria o objeto certo para o status gravado no banco
    public static Telemetria de(long id, String tipoOperacao, String nomeArquivo, Instant dataHora, String status,
                                Integer linhasLidas, String mensagem, String enviadoPor, Integer linhasImportadas) {
        if ("NORMALIZADO".equals(status)) {
            return new TelemetriaSucesso(id, tipoOperacao, nomeArquivo, dataHora, status,
                    linhasLidas, mensagem, enviadoPor, linhasImportadas);
        }
        if (status != null && status.startsWith("ERRO")) {
            return new TelemetriaErro(id, tipoOperacao, nomeArquivo, dataHora, status,
                    linhasLidas, mensagem, enviadoPor, linhasImportadas);
        }
        return new Telemetria(id, tipoOperacao, nomeArquivo, dataHora, status,
                linhasLidas, mensagem, enviadoPor, linhasImportadas);
    }
}
