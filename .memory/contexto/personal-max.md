---
title: "PersonalMax · Referências da versão 2.0.0"
tags: ["personal-max", "prescricao", "2.0.0"]
tier: "working"
---
# PersonalMax · Referências da versão 2.0.0

O PersonalMax é uma aplicação web em português do Brasil para montar, publicar e acompanhar treinos. O repositório dellanio/personal-max usa React, TypeScript, Node.js 24 e SQLite. Consulte README.md, docs/PLANO.md e docs/superpowers/plans/2026-12-27-personal-max.md.

A versão 1.1 inclui periodização (F01) e técnicas de intensidade (F02). A versão 1.2 inclui substituições por linha e versão (F03) e o portal individual (F04). A evolução atribui o resultado ao movimento executado e conserva a prescrição. O titular gera o convite e o aluno confirma o e-mail por código. O portal exige SMTP e conexão. Os links individuais mantêm sua própria fila offline. Web Locks e um contador anônimo por cópia no IndexedDB protegem as edições entre abas. Sem esses recursos, prefira uma aba por treino. Consulte docs/SUBSTITUICOES.md e docs/PORTAL.md.

A versão 1.3 aplica restrições por aluno, equipamento e família na seleção, nas trocas, na importação e na publicação (F06). Somente o titular edita as regras. O motivo privado fica cifrado. Links incompatíveis ficam suspensos até publicar uma nova ficha compatível. A cópia offline depende da próxima conexão, avise o aluno diretamente. Consulte docs/RESTRICOES.md.

A versão 1.4 inclui a agenda de aulas (F07), os lembretes opcionais do portal (F08) e a leitura de PDF digitalizado em português no aparelho (F09). A presença na agenda não conta como treino. A reserva confere sobreposição de aluno e professor em transação. Web Push requer VAPID e consentimento por aparelho. O OCR exige revisão de cada linha. Valide Web Push e desempenho do OCR em aparelho de entrada antes do piloto. Consulte docs/AGENDA.md, docs/LEMBRETES.md e docs/OCR.md.

A versão 1.5 acrescenta assinaturas da plataforma e recebimentos diretos do personal em contas Stripe separadas de teste (F10). O Pix manual continua disponível. O domínio próprio verificado por TXT, CNAME e TLS oferece atalhos revogáveis para o endereço oficial (F11). As duas opções ficam desligadas sem configuração. Antes do piloto, valide as operações no sandbox autorizado e ensaie a retirada dos atalhos no proxy. Consulte docs/PAGAMENTOS.md e docs/DOMINIOS.md.

A versão 2.0 acrescenta duas áreas opcionais do portal. PDF alimentar (F12) exige autor verificado, autorização do aluno e ClamAV local. Uma lista ausente ou inválida pausa a entrega. Com a opção ligada, uma lista vazia explícita remove as autorias. O relógio (F13) usa apenas simulador local e pede confirmação para associar uma atividade. O personal não herda essas permissões. Consulte docs/ALIMENTACAO.md, docs/RELOGIO.md e docs/HOMOLOGACAO.md. A implantação, as credenciais profissionais e os provedores externos dependem de homologação.

O lote F05 de 390 alterações e os 414 movimentos 3D do TalkToFit permanecem em revisão até homologação de execução e direitos. Consulte procedures/revisao-biblioteca.md. Use npm run check e npm run check:release antes de integrar uma versão. A partir da 2.0, ensaie também npm run check:upgrade com o histórico local e a compilação de produção. A seleção sem aprovações mantém 270 exercícios e 124 vídeos.