# Modelos de e-mail — Escuta Missionária

Modelos HTML para os e-mails transacionais do Supabase Auth. Foram preparados para renderização em clientes de e-mail (layout em tabelas, CSS inline e botão com fallback textual).

## Identidade visual

- Azul profundo: `#173B57`
- Azul de apoio: `#EAF1F5`
- Dourado discreto: `#C49A55`
- Fundo: `#F4F6F7`
- Texto: `#263746`
- Assinatura: **Escuta Missionária** — *Cuidar de jardins desconhecidos também faz parte da missão.*

## 1. Convite de acesso

**Supabase → Authentication → Email Templates → Invite user**

**Assunto:** Seu acesso à Escuta Missionária está pronto

**Corpo HTML:**

```html
<div style="margin:0;padding:32px 12px;background:#F4F6F7;font-family:Arial,Helvetica,sans-serif;color:#263746;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:30px 36px 26px;background:#173B57;text-align:left;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#D9C49F;font-weight:bold;">ESCUTA MISSIONÁRIA</div>
        <div style="margin-top:12px;font-family:Georgia,serif;font-size:25px;line-height:1.25;color:#ffffff;">Cuidar de jardins desconhecidos também faz parte da missão.</div>
      </td>
    </tr>
    <tr>
      <td style="padding:36px 36px 18px;">
        <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#B18443;font-weight:bold;">CONVITE INDIVIDUAL</div>
        <h1 style="margin:12px 0 18px;font-family:Georgia,serif;font-size:28px;line-height:1.2;font-weight:normal;color:#173B57;">Seu espaço está esperando por você.</h1>
        <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Olá{{ if .Data.full_name }}, {{ .Data.full_name }}{{ end }}!</p>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.75;color:#435463;">Seu cadastro foi analisado e seu acesso à Escuta Missionária foi liberado. Para começar, defina uma senha pessoal e segura.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;">
          <tr><td align="center" bgcolor="#B18443" style="border-radius:7px;">
            <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:15px 25px;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;">Definir minha senha</a>
          </td></tr>
        </table>
        <p style="margin:0 0 14px;font-size:13px;line-height:1.65;color:#657583;">Se o botão não funcionar, copie e cole este endereço no navegador:</p>
        <p style="margin:0 0 22px;font-size:12px;line-height:1.6;word-break:break-all;"><a href="{{ .ConfirmationURL }}" style="color:#315F7C;">{{ .ConfirmationURL }}</a></p>
        <div style="padding:16px 18px;background:#EAF1F5;border-left:3px solid #B18443;border-radius:4px;font-size:13px;line-height:1.65;color:#435463;">Este convite é pessoal e pode expirar. Se você não esperava recebê-lo, basta ignorar esta mensagem.</div>
      </td>
    </tr>
    <tr>
      <td style="padding:22px 36px 28px;border-top:1px solid #E8ECEF;">
        <p style="margin:0 0 7px;font-family:Georgia,serif;font-size:17px;color:#173B57;">Com cuidado e esperança,</p>
        <p style="margin:0;font-size:13px;font-weight:bold;color:#173B57;">Equipe Escuta Missionária</p>
        <p style="margin:8px 0 0;font-size:11px;line-height:1.6;color:#7B8993;">Uma iniciativa independente de escuta, acompanhamento e conexão missionária.</p>
        <p style="margin:14px 0 0;font-size:11px;color:#9AA5AD;">escutamissionaria.com.br</p>
      </td>
    </tr>
  </table>
</div>
```

## 2. Recuperação de senha

**Supabase → Authentication → Email Templates → Reset password**

**Assunto:** Um novo acesso à Escuta Missionária

**Corpo HTML:**

```html
<div style="margin:0;padding:32px 12px;background:#F4F6F7;font-family:Arial,Helvetica,sans-serif;color:#263746;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:30px 36px 26px;background:#173B57;text-align:left;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#D9C49F;font-weight:bold;">ESCUTA MISSIONÁRIA</div>
        <div style="margin-top:12px;font-family:Georgia,serif;font-size:25px;line-height:1.25;color:#ffffff;">Cuidar de jardins desconhecidos também faz parte da missão.</div>
      </td>
    </tr>
    <tr>
      <td style="padding:36px 36px 18px;">
        <div style="font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#B18443;font-weight:bold;">SEGURANÇA DA CONTA</div>
        <h1 style="margin:12px 0 18px;font-family:Georgia,serif;font-size:28px;line-height:1.2;font-weight:normal;color:#173B57;">Vamos recuperar seu acesso?</h1>
        <p style="margin:0 0 16px;font-size:16px;line-height:1.7;">Olá!</p>
        <p style="margin:0 0 18px;font-size:15px;line-height:1.75;color:#435463;">Recebemos uma solicitação para redefinir a senha da sua conta na Escuta Missionária. Se foi você, use o botão abaixo para criar uma nova senha.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;">
          <tr><td align="center" bgcolor="#B18443" style="border-radius:7px;">
            <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:15px 25px;color:#ffffff;text-decoration:none;font-size:15px;font-weight:bold;">Redefinir minha senha</a>
          </td></tr>
        </table>
        <p style="margin:0 0 14px;font-size:13px;line-height:1.65;color:#657583;">Se o botão não funcionar, copie e cole este endereço no navegador:</p>
        <p style="margin:0 0 22px;font-size:12px;line-height:1.6;word-break:break-all;"><a href="{{ .ConfirmationURL }}" style="color:#315F7C;">{{ .ConfirmationURL }}</a></p>
        <div style="padding:16px 18px;background:#EAF1F5;border-left:3px solid #B18443;border-radius:4px;font-size:13px;line-height:1.65;color:#435463;">Se você não solicitou a redefinição, ignore este e-mail. Sua senha atual continuará a mesma. Nunca compartilhe este link com outra pessoa.</div>
      </td>
    </tr>
    <tr>
      <td style="padding:22px 36px 28px;border-top:1px solid #E8ECEF;">
        <p style="margin:0 0 7px;font-family:Georgia,serif;font-size:17px;color:#173B57;">Conte com a gente.</p>
        <p style="margin:0;font-size:13px;font-weight:bold;color:#173B57;">Equipe Escuta Missionária</p>
        <p style="margin:8px 0 0;font-size:11px;line-height:1.6;color:#7B8993;">Uma iniciativa independente de escuta, acompanhamento e conexão missionária.</p>
        <p style="margin:14px 0 0;font-size:11px;color:#9AA5AD;">escutamissionaria.com.br</p>
      </td>
    </tr>
  </table>
</div>
```

## Aplicação no Supabase

1. Abra o projeto de homologação no Supabase.
2. Acesse **Authentication → Email Templates**.
3. Em **Invite user**, substitua o assunto e o corpo HTML pelo modelo 1.
4. Em **Reset password**, substitua o assunto e o corpo HTML pelo modelo 2.
5. Salve cada template.
6. Faça um novo teste de convite e um novo teste de recuperação usando contas controladas.

> Importante: os modelos usam `{{ .ConfirmationURL }}`, variável oficial do Supabase Auth. Não substitua pelo endereço do Preview manualmente: o destino é controlado pela configuração de URLs permitidas e pelo `redirectTo` enviado pela aplicação. Os convites já enviados não mudam retroativamente; os próximos e-mails usarão o novo layout.

## Observações

- O nome personalizado do convite usa `{{ if .Data.full_name }}`, pois a função de aprovação envia `full_name` como metadado do usuário. Se o provedor de e-mail não renderizar a condição Go Template, remova a expressão e deixe apenas “Olá!”.
- O HTML usa apenas texto e cores como identidade visual; quando o logotipo oficial estiver disponível em URL pública estável, pode ser inserido no cabeçalho com uma tag `img` e texto alternativo.
- Antes da produção, revisar remetente, domínio autenticado (SPF/DKIM/DMARC), URLs de redirecionamento e política de expiração dos links.
