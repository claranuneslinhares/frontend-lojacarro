import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Builder, By, until } from 'selenium-webdriver';

const CONFIG = {
  url: 'http://localhost:4200',

  // Informe uma conta GERENTE que já exista no seu banco.
  gerenteEmail: 'gerente.demo@exemplo.com',
  gerenteSenha: 'SenhaDeTeste123',

  espera: 20000
};

async function executar(nome, acao) {
  let navegador;

  try {
    navegador = await new Builder()
      .forBrowser('chrome')
      .build();

    await navegador.manage().window().maximize();
    await acao(navegador);
  } catch (erro) {
    if (navegador) {
      try {
        await mkdir('e2e/evidencias', { recursive: true });

        const imagem = await navegador.takeScreenshot();

        await writeFile(
          `e2e/evidencias/${nome}-${Date.now()}.png`,
          imagem,
          'base64'
        );
      } catch (erroImagem) {
        console.error('Não foi possível salvar a imagem:', erroImagem.message);
      }
    }

    throw erro;
  } finally {
    if (navegador) {
      await navegador.quit();
    }
  }
}

async function elemento(navegador, seletor) {
  const encontrado = await navegador.wait(
    until.elementLocated(By.css(seletor)),
    CONFIG.espera
  );

  await navegador.wait(
    until.elementIsVisible(encontrado),
    CONFIG.espera
  );

  return encontrado;
}

async function clicar(navegador, seletor) {
  const encontrado = await elemento(navegador, seletor);

  await navegador.wait(
    until.elementIsEnabled(encontrado),
    CONFIG.espera
  );

  await encontrado.click();
}

async function preencher(navegador, nome, valor) {
  const campo = await elemento(
    navegador,
    `input[name="${nome}"]`
  );

  await campo.clear();
  await campo.sendKeys(valor);
}

async function esperarCaminho(navegador, caminho) {
  await navegador.wait(async () => {
    const endereco = new URL(await navegador.getCurrentUrl());
    return endereco.pathname === caminho;
  }, CONFIG.espera, `A página esperada não abriu: ${caminho}`);
}

async function login(navegador, email, senha) {
  await navegador.get(`${CONFIG.url}/login`);

  await preencher(navegador, 'email', email);
  await preencher(navegador, 'senha', senha);
  await clicar(navegador, 'main form button');
}

test('Recusa login com senha incorreta', {
  timeout: 120000
}, async () => {
  await executar('login-invalido', async navegador => {
    await login(
      navegador,
      CONFIG.gerenteEmail,
      `SenhaIncorreta-${randomUUID()}`
    );

    const aviso = await elemento(
      navegador,
      'main [role="alert"]'
    );

    assert.ok(
      (await aviso.getText()).trim().length > 0,
      'Deveria apresentar uma mensagem de erro.'
    );

    await esperarCaminho(navegador, '/login');

    assert.equal(
      (await navegador.findElements(
        By.css('nav a[href="/admin"]')
      )).length,
      0,
      'Não deveria mostrar o painel para quem não entrou.'
    );
  });
});

test('Login do gerente abre automaticamente o painel', {
  timeout: 120000
}, async () => {
  await executar('login-gerente', async navegador => {
    await login(
      navegador,
      CONFIG.gerenteEmail,
      CONFIG.gerenteSenha
    );

    // O teste não navega para /admin:
    // quem precisa redirecionar é a aplicação.
    await esperarCaminho(navegador, '/admin');

    const linkGestao = await elemento(
      navegador,
      'nav a[href="/admin/agendamentos"]'
    );

    assert.equal(
      (await linkGestao.getText()).trim(),
      'Agendamentos'
    );

    await linkGestao.click();
    await esperarCaminho(navegador, '/admin/agendamentos');

    const titulo = await elemento(navegador, 'main h1');

    assert.equal(
      (await titulo.getText()).trim(),
      'Gerenciar agendamentos'
    );
  });
});

test('Cliente cadastra conta, agenda e cancela test drive', {
  timeout: 180000
}, async () => {
  await executar('agenda-cliente', async navegador => {
    // Uma conta nova evita misturar reservas de execuções anteriores.
    const email = `selenium.${randomUUID()}@exemplo.com`;
    const senha = 'ClienteTeste123!';

    await navegador.get(`${CONFIG.url}/cadastro`);

    await preencher(navegador, 'nome', 'Cliente Selenium');
    await preencher(navegador, 'email', email);
    await preencher(navegador, 'senha', senha);
    await clicar(navegador, 'main form button');

    await esperarCaminho(navegador, '/login');
    await login(navegador, email, senha);
    await esperarCaminho(navegador, '/veiculos');

    assert.equal(
      (await navegador.findElements(
        By.css('nav a[href="/admin"]')
      )).length,
      0,
      'Cliente não deve ter menu administrativo.'
    );

    // Abre o primeiro veículo disponível no catálogo.
    await clicar(navegador, 'main article.card a');
    await clicar(navegador, 'main a[href^="/agendar/"]');

    const campoData = await elemento(
      navegador,
      'input[name="data"]'
    );

    // Escolhe uma data futura no fuso usado pela agenda.
    const dataFutura = new Date(Date.now() + 7 * 86400000);

    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(dataFutura);

    const parte = tipo =>
      partes.find(item => item.type === tipo).value;

    const data = `${parte('year')}-${parte('month')}-${parte('day')}`;

    // Preenche o campo de data sem depender do formato regional do Windows.
    await navegador.executeScript(`
      const campo = arguments[0];
      const definir = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype, 'value'
      ).set;

      definir.call(campo, arguments[1]);
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      campo.dispatchEvent(new Event('change', { bubbles: true }));
    `, campoData, data);

    const opcao = await navegador.wait(async () => {
      const opcoes = await navegador.findElements(
        By.css('select[name="horario"] option')
      );

      for (const item of opcoes) {
        if (await item.getAttribute('value')) {
          return item;
        }
      }

      return false;
    }, CONFIG.espera, 'Nenhum horário disponível foi encontrado.');

    const horario = await opcao.getText();
    await opcao.click();

    await clicar(navegador, 'main form button');
    await esperarCaminho(navegador, '/meus-agendamentos');

    await navegador.wait(async () => {
      const linhas = await navegador.findElements(
        By.css('main tbody tr')
      );

      for (const linha of linhas) {
        const texto = await linha.getText();

        if (texto.includes('CONFIRMADO') && texto.includes(horario)) {
          return true;
        }
      }

      return false;
    }, CONFIG.espera, 'A reserva confirmada não apareceu na lista.');

    await clicar(navegador, 'main tbody button.perigo');

    const confirmacao = await navegador.wait(
      until.alertIsPresent(),
      CONFIG.espera
    );

    await confirmacao.accept();

    await navegador.wait(async () => {
      const tabela = await elemento(navegador, 'main tbody');
      return (await tabela.getText()).includes('CANCELADO');
    }, CONFIG.espera, 'A reserva não apareceu como cancelada.');

    assert.equal(
      (await navegador.findElements(
        By.css('main tbody button.perigo')
      )).length,
      0,
      'A reserva cancelada não deve oferecer novo cancelamento.'
    );
  });
});