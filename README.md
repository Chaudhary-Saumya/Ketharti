# Ketharti Venture website

    npm install
    npm run dev      # local development
    npm run build    # production files in dist/

## Replace before launch
- `src/data/site.js`: email, phone, WhatsApp number, address, hours (all sample values),
  plus product names, descriptions, packing and minimum order quantities (all sample).
- `public/img/`: computer-rendered placeholder images. Add real photos and update the
  `image` names in `site.js`. The About page image is set in `src/pages/About.jsx`.
- About page and process copy: check that each statement matches how you actually work.

## Contact form
There is no backend. It prepares an email or WhatsApp message for the visitor to send.
To collect enquiries on a server, change `submit` in `src/pages/Contact.jsx`.
