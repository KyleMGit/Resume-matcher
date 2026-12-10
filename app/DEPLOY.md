# Putting Resume Matcher on a private page

The hosted app shows nothing but a sign-in page until the shared password is entered.
It still carries scrubbed (not anonymous) resume text, so:

- Agree it with the team first. TECHNICAL_REFERENCE says the cleaned resume text is not to be published.
- Use a private image registry, or let the host build from an upload. Never a public registry or a public repository.
- Share the password by message, not on a slide or in the repository. Change it by changing `RM_PASSWORD` and restarting.

## What the host needs

- Runs a container, gives it HTTPS, and lets you set secret environment variables (Fly.io, Render, Railway and Cloud Run all do).
- About 1 GB of memory. The image is roughly 600 MB.
- One instance only: sign-ins and pasted descriptions are held in memory.

## Settings

| Variable | Value |
|---|---|
| `RM_PASSWORD` | The shared password, 12 characters or more. Set it as a secret. |
| `RM_HOSTS` | Host names the app answers as, comma separated, e.g. `matcher.example.com`. Anything else gets a 403. |
| `PORT` | Port to listen on. Defaults to 8080 in the image. |

Health check path: `/healthz`.

## Steps

1. Buy the domain.
2. Create the app on the host and set the two secrets.
3. From the project root: `docker build -f app/Dockerfile -t resume-matcher .`, then deploy with the host's own command.
4. Point the domain at the host (it will give you a CNAME or A record) and add the name to `RM_HOSTS`.
5. Open the address, sign in, open a project.
6. Read the host's log for `Encoder against the stored vectors on this machine`. About 0.99 means pasted
   descriptions and resumes are scored fairly. Much lower means this host's processor encodes text differently
   (`HANDOFF.md`, "Encoder and processor"): stored rankings are still right, pasted text is not, and the New match
   page says so. Try another machine size or region.

## On Fly.io, without a domain

`fly.toml` at the project root holds the settings (written by hand on 2026-12-07 and not yet run). Fly gives the
app an HTTPS address of its own, so the domain can wait.

    fly auth login
    fly apps create <name>                      # then put the same name in fly.toml
    fly secrets set RM_PASSWORD=<12 or more characters> RM_HOSTS=<name>.fly.dev
    fly deploy
    fly logs                                    # step 6 above

The image is built on Fly from the upload and kept in Fly's registry for the app, which is private.

## Try the hosted mode on this computer

    set RM_PASSWORD=a-long-test-password
    set RM_HOSTS=127.0.0.1
    .venv\Scripts\python.exe -B -m app.server --hosted --port 8799

The sign-in cookie is marked Secure, so a browser will only keep it over HTTPS. Use this to check
that pages and the API are refused without it, not to use the app.

## What protects it

- One shared password, compared in constant time. Ten wrong tries in five minutes lock sign-in for everyone until the window passes.
- Session cookie: random, HttpOnly, Secure, SameSite=Strict, 12 hours, held in memory.
- Requests from other sites are refused (Origin and Host checks). Search engines are told not to index.
- Everyone who signs in sees the same pasted descriptions. Do not paste anything private.
