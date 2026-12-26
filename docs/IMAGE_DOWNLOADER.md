# Image Downloader

Paste a website address, see its images with their native resolution and file size, choose the ones you want and download them as one ZIP.

## Setup

1. Deploy the components listed in `manifest/package.xml`.
2. Assign the **Image Downloader User** permission set, to administrators too. Without it, Salesforce refuses the requests to websites.
3. Open the **Image Downloader** tab in the My Trackers app.

## Allowing websites

Salesforce only calls registered websites. The first time you use a site, the component shows its name and an **Allow and continue** button. Images often sit on a different site from the page, so you may be asked a second time.

- Allowing a site points one of ten named credentials (`Image_Site_01` to `Image_Site_10`) at it and shows the site as its label. Do not edit these by hand: the label and the URL must match. When all ten are taken, the one changed longest ago is reused.
- Allowing a site needs permission to manage named credentials, which administrators have. Other users can use the sites already allowed.
- Deploying the named credentials again clears the list of allowed sites.

## What it finds

Image tags (the largest version offered), lazy-loaded images, `picture` elements, CSS backgrounds in the page, video posters, icons, social sharing images and links to image files.

When a name looks like a thumbnail's (`photo1t.jpg`, `photo-150x150.jpg`, `photo_thumb.jpg`), the full-size file is tried first and the thumbnail is used if there is none.

## Limits

- Images added by JavaScript, CSS files or a sign-in are not found.
- Some sites refuse automated requests. Their message shows the status, such as 403.
- An image can be up to 50 MB, or 2 MB when its site does not send files in parts.
- Only public HTTPS sites on the standard port work.
