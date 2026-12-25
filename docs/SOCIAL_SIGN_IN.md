# Google and Apple sign-in

The login page opens each provider's own popup and sends the identity token to
the same endpoints the app uses, `POST /api/auth/google` and
`POST /api/auth/apple`. The API validates it and opens the account that already
has that provider or that verified e-mail, so the player is the same in both.

The ids below are public. There is no secret in the site. A provider whose id
is empty is not shown.

| Variable of the repository (Settings, Secrets and variables, Actions, Variables) | Value |
| --- | --- |
| `GOOGLE_CLIENT_ID` | The project's **Web** client, `658221179033-9k1dph880e1cjictc65p3688cpgcv7hp.apps.googleusercontent.com`. The API already accepts it. |
| `APPLE_CLIENT_ID` | The Services ID created below. |

Changing a variable takes effect on the next deploy of `main`.

## Google, once

Google Cloud, project `mythstride`, *APIs & Services, Credentials*, the Web
client above: add `https://playmythstride.com` to **Authorized JavaScript
origins**. No redirect URI is needed.

## Apple, once

1. Apple Developer, *Certificates, Identifiers & Profiles, Identifiers, +,
   Services IDs*: create `com.playmythstride.mythstride.web`.
2. Open it, enable **Sign in with Apple**, *Configure*:
   - Primary App ID: `com.playmythstride.mythstride`. This is what makes Apple
     give the site the same user id it gives the app.
   - Domain: `playmythstride.com`
   - Return URL: `https://playmythstride.com/login/`
3. **Only then** add that identifier to `AppleAuth:ValidAudiences` in the API and
   release it. Accepting an identifier that is not registered to us yet would let
   whoever registers it first sign in as our players.

No key and no file on the domain are needed: the site only uses the identity
token that the popup returns.

## Limits

- Apple does not accept `localhost` or an IP address as a return URL.
- Players are created in the app. Somebody who signs in here first gets an
  account and a message asking to create the player in the app.
