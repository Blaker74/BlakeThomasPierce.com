# Adding the YouTube link for All Y'all

Search the repository for data-youtube="PENDING". There are four placeholders:

- index.html: two in the featured All Y'all card (#all-yall-featured), for "Listen on YouTube" and "Watch on YouTube".
- index.html: one in the song catalog card (article.song-card[data-slug="all-yall"]).
- songs/all-yall/index.html: one in the cover column, directly below the song metadata.

For a YouTube URL such as https://youtu.be/VIDEO_ID or https://www.youtube.com/watch?v=VIDEO_ID, replace PENDING in all four with the 11-character video ID only.

You can leave the hidden attributes as they are. assets/js/all-yall.js builds https://youtu.be/<ID> and reveals the links, including the "Listen on" container on the song page. On the featured homepage card, the temporary "Listen to the full song" primary button is then replaced by "Listen on YouTube". While the value is PENDING, empty, or invalid, the YouTube links remain hidden and have no URL.

The self-hosted MP3 players on the homepage and song page continue to work after adding YouTube.

Optional structured data: after publishing, add a sameAs property containing the YouTube URL to the All Y'all MusicRecording objects in the JSON-LD of index.html and songs/all-yall/index.html. Store buttons were intentionally omitted and can be added to the same cards when store links exist.
