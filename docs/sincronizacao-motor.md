# Sincronização do motor

O Futebol-HTML é a fonte de verdade. O Arena-Campeonatos mantém o motor em arena/ e uma ponte própria (arena/js/championship-bridge.js e match-core.js).

## Fluxo automático

Uma automação externa do ChatGPT acompanha os PRs integrados ao Futebol-HTML e prepara um PR correspondente neste repositório. O merge é realizado somente após os testes e verificações de integração passarem. Alterações diretas sem PR não disparam esse monitor; nesses casos, solicitar sincronização ou usar o procedimento manual abaixo.

## Uso pelo GitHub (alternativa manual)

1. Homologue a versão no Futebol-HTML e copie o SHA completo do commit (40 caracteres).
2. No Arena-Campeonatos, abra Actions > Sincronizar motor Arena Futebol > Run workflow, na main.
3. Informe o SHA. A rotina importa HTML, JavaScript, CSS e diretórios de mídias conhecidos; aplica as adaptações locais e valida os ganchos, os áudios referenciados e a sintaxe JS.
4. Revise o Pull Request gerado. Teste uma partida avulsa e uma partida de campeonato (gols, autoria, placar, resultado, classificação, Neon/Neon 2, áudio, celular). Só então faça merge.
5. Se falhar, consulte o log. Alterações em trechos integrados exigem revisão dos adaptadores; não force a sincronização.

A opção Settings > Actions > General > Workflow permissions > Allow GitHub Actions to create and approve pull requests deve estar habilitada. O workflow não aprova PRs nem faz merge. Se a organização impedir essa opção, use o procedimento local abaixo.

## Uso local (Git, Python 3 e Node.js)

```sh
git switch main
git pull --ff-only
git switch -c sync/motor-nova-versao
python3 scripts/sync_engine.py --ref SHA_COMPLETO
git add arena
git commit -m "Sincronizar motor"
git push -u origin HEAD
```

Abra o PR no GitHub. Para comparar sem escrever use --check.

## Proteções e limites

- Não altera arquivos de cadastro, regras, temporadas, resultados, manager.js, match-core.js ou a ponte.
- O SHA importado é gravado em arena/engine-source.json.
- Adaptações textuais têm correspondência única obrigatória; incompatibilidades interrompem o processo. A versão da origem é extraída do título e o cache de JS/CSS é invalidado pelo SHA do motor.
- Novos caminhos de dependências fora dos diretórios conhecidos precisam de revisão.
- Mídias antigas não são apagadas automaticamente.
- Testes estáticos não substituem homologação de partidas.
- Para desfazer uma atualização já publicada, reverta o PR de sincronização; não restaure backups de campeonatos desnecessariamente.
