# Coven de Bogotá

Quiero crear una página para un coven de brujas y brujos de bogotá

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7a8f8e6f-66fd-49ce-b9a9-ea7e966f593f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Community setup with your own Supabase project

The community uses its own Supabase Auth and database. Create a Supabase project, then run
`supabase/community-schema.sql` in that project's SQL Editor. This creates pending member
applications, private posts and comments, and row-level security policies. Existing Lovable
accounts and data are not copied; members must register again.

Configure these values locally and in Cloudflare Pages/Workers:

| Variable                        | Use                                                                     |
| ------------------------------- | ----------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Supabase project URL, available in the browser build                    |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key, available in the browser build                |
| `SUPABASE_URL`                  | Same project URL, used by server functions                              |
| `SUPABASE_PUBLISHABLE_KEY`      | Same publishable key, used to validate signed-in sessions               |
| `SUPABASE_SERVICE_ROLE_KEY`     | Server-only Supabase service role key; never prefix it with `VITE_`     |
| `COMMUNITY_ADMIN_EMAILS`        | One or more distinct administrator emails, comma-separated; server-only |
| `LOVABLE_API_KEY`               | Keeps email notifications enabled for the existing contact form         |

Set the `VITE_` variables in Cloudflare's build environment and the server variables in the
Worker's runtime environment. Mark `SUPABASE_SERVICE_ROLE_KEY` as a secret. After saving the
configuration, redeploy the Worker. In Supabase Auth URL Configuration, add the production site
URL to the allowed redirect URLs. Keep email confirmation enabled so applicants verify their
address before the administration reviews access.
