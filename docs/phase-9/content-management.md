# Content management — text and external image URLs

Nexus owns its content records in PostgreSQL. Posts and chat messages are authored and persisted within Nexus, not merely delegated to a connected social platform.

- Text remains the primary content. Post text is required; a message may contain text, an image URL, or both.
- Posts and messages may include one optional external image URL. URLs must be HTTP(S) and are validated server-side.
- Nexus stores the URL string only; it does not upload, proxy, transform, or host image files.
- Image URLs may become unavailable, change, redirect, or expose a third-party resource. UI previews are best-effort and links can be opened directly.
- External URLs are not guaranteed to be safe or private. HTTPS is preferred; users should not share sensitive URLs.
- Publishing adapters may have platform-specific media rules; this generic field does not imply live provider publishing support.

Schema: `posts.image_url` and `messages.image_url`.
