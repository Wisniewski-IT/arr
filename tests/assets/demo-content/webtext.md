---
template: default
meta_title: ARR Demo
meta_description: "Demo content for the arr Payload platform — posts about the read-model pipeline and the biti design system."
---

# ARR Demo

A demo site pushed into the arr Payload platform. Every page here is
mockup content in the w1t.org format — same structure, same frontmatter,
original text.

<witSpace size="800" maxTilt="38" weatherGuess="true" authors="dominik@3:near,leon@5:near,lukas@6:near,claudia@9:near,melkador@12:near,manfred@20:near,trurl@0:far,pirx@14:far" />

The posts document how the platform itself works: a derived read model
fed by REST pushes, markdown converted to Lexical on validate, drafts
behind an editor gate, and a plugin architecture that keeps features
removable.

The cube above is the WIT logo extruded into a wireframe solid — a biti
organism rendered from a single markdown tag in this page's source. Move
the pointer across the page to tilt it; the dots on the vertices light
up as you approach them and reveal the author cards pinned to them.

If you would rather read than play, the FAQ answers the questions every
visitor asks first — hover the links to preview the answer before you
commit to the click:

- [Is this a real website?](/faq#real-website){preview}
- [Where does the content come from?](/faq#content-source){preview}
- [Can I edit pages in the admin?](/faq#admin-editing){preview}
- [What is the jobs section?](/faq#jobs-section){preview}

The previews are not written by hand — the platform resolves each link
server-side at render time, pulling the matching section out of the
linked page. Editors never maintain teaser text for internal links.
