# YouTube link for Nobody to Somebody

The official audio is live at https://youtu.be/Nt1HTipAJXY (video ID Nt1HTipAJXY).

The four YouTube links are active in:
- index.html: two in the featured Nobody to Somebody card (#nobody-to-somebody-featured), for "Listen on YouTube" and "Watch on YouTube".
- index.html: one in the song catalog card (article.song-card[data-slug="nobody-to-somebody"]).
- songs/nobody-to-somebody/index.html: one in the cover column, directly below the song metadata.

Each link has both an href (https://youtu.be/Nt1HTipAJXY) and data-youtube="Nt1HTipAJXY". assets/js/all-yall.js uses data-youtube to set the link. If the video changes, update both attributes on all four links.

The YouTube video is embedded on the homepage (https://www.youtube-nocookie.com/embed/Nt1HTipAJXY) and on the song page. Both the homepage and the song page also retain the self-hosted MP3 player.

The YouTube URL is also included in the Nobody to Somebody sameAs and VideoObject JSON-LD entries in index.html and songs/nobody-to-somebody/index.html, and in the Nobody to Somebody video entry in sitemap.xml. No store buttons have been added yet.
