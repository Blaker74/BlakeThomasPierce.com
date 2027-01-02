# YouTube link for Sikeston

The official audio is live at https://youtu.be/GfqFNlJjn68 (video ID GfqFNlJjn68).

The four YouTube links are active in:
- index.html: two in the featured Sikeston card (#sikeston-featured), for "Listen on YouTube" and "Watch on YouTube".
- index.html: one in the song catalog card (article.song-card[data-slug="sikeston"]).
- songs/sikeston/index.html: one in the cover column, directly below the song metadata.

Each link has both an href (https://youtu.be/GfqFNlJjn68) and data-youtube="GfqFNlJjn68". assets/js/all-yall.js uses data-youtube to set the link. If the video changes, update both attributes on all four links.

The YouTube video is embedded on the homepage (https://www.youtube-nocookie.com/embed/GfqFNlJjn68) and on the song page. Both the homepage and the song page also retain the self-hosted MP3 player.

The YouTube URL is also included in the Sikeston sameAs and VideoObject JSON-LD entries in index.html and songs/sikeston/index.html, and in the Sikeston video entry in sitemap.xml. No store buttons have been added yet.
