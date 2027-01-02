# YouTube link for All Y'all

The official audio is live at https://youtu.be/G08eauGql9U (video ID G08eauGql9U).

The four YouTube links are active in:
- index.html: two in the featured All Y'all card (#all-yall-featured), for "Listen on YouTube" and "Watch on YouTube".
- index.html: one in the song catalog card (article.song-card[data-slug="all-yall"]).
- songs/all-yall/index.html: one in the cover column, directly below the song metadata.

Each link has both an href (https://youtu.be/G08eauGql9U) and data-youtube="G08eauGql9U". assets/js/all-yall.js uses data-youtube to set the link. If the video changes, update both attributes on all four links.

The YouTube video is embedded on the homepage (https://www.youtube-nocookie.com/embed/G08eauGql9U) and on the song page. The song page also retains the self-hosted MP3 player.

The YouTube URL is also included in the All Y'all sameAs and VideoObject JSON-LD entries in index.html and songs/all-yall/index.html, and in the All Y'all video entry in sitemap.xml. No store buttons have been added yet.
