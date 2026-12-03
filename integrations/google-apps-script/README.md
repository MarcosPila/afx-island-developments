# Booking and email for the AFX website (Google Apps Script)

This small script lets the website do two things using Alberto's own Google account, with no paid service and no third party:

- **Email:** the estimate form's "Send request" button emails `afxdevelopments@gmail.com`, and sends the customer a short confirmation if they gave an email address.
- **Calendar:** the form shows the free visit times read from Alberto's Google Calendar. When someone picks one, the script adds an "Estimate visit" event to the calendar (inviting the customer if they gave an email) so the time cannot be booked twice.

Until the setup below is done, the website works exactly as before: the form only opens the visitor's own text or email app, and no booking options are shown.

## Setup (about 10 minutes, signed in as afxdevelopments@gmail.com)

1. Go to <https://script.google.com> and choose **New project**. Name it "AFX website booking".
2. Delete the sample code and paste in the whole of `Code.gs` from this folder.
3. Near the top, check the settings in `CONFIG`. **The working hours are placeholders** (Monday to Friday, 9:00 to 17:00, 60-minute visits, bookable from 24 hours ahead up to 14 days ahead). Change `HOURS`, `VISIT_MINUTES`, `DAYS_AHEAD` and `MIN_NOTICE_HOURS` to what Alberto wants.
4. In the toolbar, choose the function **setup** and press **Run**. Google asks for permission to use Calendar and Gmail. Because this is your own script, it shows an "unverified app" warning: choose **Advanced**, then **Go to AFX website booking**, then **Allow**. The log at the bottom should list a few free times.
5. Press **Deploy > New deployment**, choose type **Web app**, set **Execute as: Me** and **Who has access: Anyone**, and press **Deploy**. Copy the **Web app URL** (it ends in `/exec`).
6. Put that address in `js/config.js` in the website (`api: 'https://script.google.com/macros/s/.../exec'`) and publish the site. Anyone who has the address can use the form, which is how a public form works.
7. Test it on the estimate page: send a request, then book a visit. You should get the email, see the event in the calendar, and (if you used a real email address) get the confirmation and invite.

## How it behaves

- Any event on the calendar blocks the times it overlaps, including all-day events (for example "Away"). Mark an event as **Free** in Google Calendar if it should not block bookings.
- A time can only be booked once: if two people pick the same time, the second is told it was just taken and picks another.
- A hidden form field catches most spam bots, and the script refuses more than a few requests an hour from the same email or phone number.
- The script stores nothing of its own: no spreadsheet and no database. The data lives only in Alberto's Gmail and Google Calendar.
- Photos can't be sent through the form. The page tells people to text or email them.
- Google limits how many emails a free account can send a day (about 100). That is far more than this needs.

## Changing it later

After editing `Code.gs`, choose **Deploy > Manage deployments**, edit the deployment, choose **New version** and press **Deploy**. The web app address stays the same.

## Privacy

Once this is switched on, the Privacy page (`privacy.html` and its PDF) already describes it: requests and bookings go to AFX's Google account, and the estimate page asks Google for free times when it opens. If you decide not to switch it on, remove those sentences from the Privacy page and regenerate the PDF (`python tools/make-privacy-pdf.py`).
