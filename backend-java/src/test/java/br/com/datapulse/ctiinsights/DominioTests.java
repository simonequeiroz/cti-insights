package br.com.datapulse.ctiinsights;

import br.com.datapulse.ctiinsights.model.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class DominioTests {
    @Test void encapsulamentoComposicaoEPolimorfismo() {
        var servico = new Servico(1, "Firewall");
        var consultor = new Consultor(2, "Ana");
        var lista = new ArrayList<>(List.of(servico));
        var contrato = new Contrato(3, LocalDate.of(2025, 1, 1), lista);
        lista.clear();
        var cliente = new Cliente(4, consultor, "C01", "Alfa", "Indústria", "A",
                BigDecimal.TEN, contrato, "Campinas", "SP");
        var insight = new Insight(5, 6, "Oportunidade");
        var telemetria = new Telemetria(6, "UPLOAD", "teste.xlsx", Instant.EPOCH,
                "NORMALIZADO", 1, "", "Ana", 1);
        List<Entidade> entidades = List.of(cliente, consultor, servico, contrato, insight, telemetria);
        assertThat(entidades.stream().map(Entidade::resumo).toList())
                .containsExactly("C01 — Alfa", "Ana", "Firewall", "Contrato 3 — 1 serviço(s)", "Oportunidade", "UPLOAD — NORMALIZADO");
        assertThat(cliente.getContrato().getServicos()).containsExactly(servico);
        assertThat(cliente.getConsultor()).isSameAs(consultor);
        assertThatThrownBy(() -> contrato.getServicos().clear()).isInstanceOf(UnsupportedOperationException.class);
    }

    // Herança e polimorfismo: a mesma chamada resumo() muda conforme a classe filha
    @Test void telemetriaDeSucessoEDeErro() {
        Telemetria sucesso = Telemetria.de(1, "UPLOAD", "carteira.xlsx", Instant.EPOCH, "NORMALIZADO", 32, "", "Ana", 32);
        Telemetria erro = Telemetria.de(2, "UPLOAD", "carteira.xlsx", Instant.EPOCH, "ERRO_ETL", 32,
                "Não foi possível concluir o ETL.", "Ana", null);
        Telemetria processando = Telemetria.de(3, "UPLOAD", "carteira.xlsx", Instant.EPOCH, "PROCESSANDO", 32, "", "Ana", null);

        assertThat(sucesso).isInstanceOf(TelemetriaSucesso.class);
        assertThat(erro).isInstanceOf(TelemetriaErro.class);
        assertThat(processando.getClass()).isEqualTo(Telemetria.class);
        assertThat(List.of(sucesso, erro, processando).stream().map(Telemetria::resumo).toList()).containsExactly(
                "UPLOAD — NORMALIZADO — 32 cliente(s) importado(s)",
                "UPLOAD — ERRO_ETL — Não foi possível concluir o ETL.",
                "UPLOAD — PROCESSANDO");
    }

    // Encapsulamento com regra: o objeto não nasce com nível fora de A, B ou C
    @Test void clienteSoAceitaNivelABC() {
        assertThatThrownBy(() -> new Cliente(1, null, "C01", "Alfa", "Indústria", "D",
                BigDecimal.TEN, null, "Campinas", "SP"))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("A, B ou C");
        assertThatThrownBy(() -> new Cliente(1, null, "C01", "Alfa", "Indústria", null,
                BigDecimal.TEN, null, "Campinas", "SP"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(new Cliente(1, null, "C01", "Alfa", "Indústria", "B",
                BigDecimal.TEN, null, "Campinas", "SP").getNivel()).isEqualTo("B");
    }
}
