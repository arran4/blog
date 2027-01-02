---
title: "A Survey of PHP Forums: phpBB 2 and 3, MyBB, SMF, FluxBB, PunBB and bbPress"
date: 2027-01-01T10:37:00+11:00
draft: false
tags: ["forums", "phpbb", "mybb", "smf", "php", "mysql", "testing", "fixtures"]
categories: ["Software Development"]
author: "Arran Ubels"
discussion: "https://github.com/arran4/blog/discussions/354"
---
<!-- cspell:words bbPress FluxBB MyBB PunBB phpBB smilies subforums wordmatch Foro Invision autologin banlist bitfield membergroups phpass prosilver screenshotted sentbox stickies usergroups -->

Forums are one of the oldest shapes of web application, and the PHP/MySQL
generation of them ran a large part of the internet for about two decades.
If you are writing a tool that has to read, convert, archive or otherwise
understand forum data, "support phpBB" turns out to be a much bigger
statement than it looks: the schema, the permission model and even the way
post text is stored changed repeatedly within a single major version line,
let alone between competing packages.

So I built a survey. Seventeen installs, each one genuinely installed with
its own installer in a container (Apache, period-appropriate PHP, MariaDB),
populated with comparable synthetic content, screenshotted, dumped to SQL,
re-imported into a fresh database and booted again from the dump. The
content is lorem ipsum; the structure, permissions and feature states are
the point. This post is the tour.

## What was installed

Major version lines only, last stable release of each:

| System | Versions | Era |
| --- | --- | --- |
| phpBB 2 | 2.0.0, 2.0.6, 2.0.11, 2.0.17, 2.0.19, 2.0.23 | 2002–2008 |
| phpBB 3 | 3.0.14, 3.1.12, 3.2.11, 3.3.20 | 2007–present |
| MyBB | 1.6.18, 1.8.41 | 2010–present |
| SMF | 2.0.19, 2.1.8 | 2011–present |
| FluxBB | 1.5.11 | 2010–2018 |
| PunBB | 1.4.6 | 2008–2015 |
| bbPress | 2.6.26 on WordPress 7.2 | 2011–present |

The phpBB 2 versions were chosen to bracket every schema change in the
2.0.x line. vBulletin, XenForo and Invision Community are proprietary and
not included; Discourse and NodeBB are not PHP/MySQL.

Each install got roughly the same population, adapted to its schema:
120–161 users (administrator, moderators, group leaders, banned, inactive,
hidden and regulars with varied preferences, signatures and avatars), groups
with forum permissions (open, closed, hidden and pending where supported),
categories and forums including private, hidden, locked and guest-posting
ones, 400–597 topics and 2,600–4,469 posts with authentic BBCode storage
(nested quotes, code, lists, colour and size, links, images, smilies),
stickies and announcements, polls and private messages in their various
folder and read states where the package supports them, ranks, bans, a word
censor, and style customisation stored in the database. Features a package
does not have in core are absent, not faked: FluxBB and PunBB have no core
private messages, polls, subforums or attachments, and bbPress has no core
BBCode, signatures, ranks, private messages or polls.

## phpBB 2: one version number, several schemas

phpBB 2.0.0 shipped in 2002 and the line ran until 2.0.23 in 2008. Visually
it barely changed — subSilver, table layout, the same index — which makes
the screenshots look repetitive until you read the dumps.

![phpBB 2.0.0 forum index](phpbb2-2.0.0-index-guest.jpg)
*phpBB 2.0.0 (2002), index as a guest.*

![phpBB 2.0.0 topic with BBCode](phpbb2-2.0.0-viewtopic-bbcode.jpg)
*phpBB 2.0.0 topic: BBCode is stored first-pass, as `[b:uid]`, with the uid in its own column.*

The changes that matter to a data tool are underneath: a `confirm` table
for visual confirmation appears by 2.0.6, visual confirmation moves into
core in 2.0.11, sessions gain an admin flag by 2.0.17, autologin keys
(`sessions_keys`) and login throttling arrive in 2.0.19, and search gains
flood control configuration by 2.0.23. Passwords are unsalted MD5
throughout. Permissions are a simple per-forum auth level (ALL, REG,
PRIVATE, MOD, ADMIN) plus `auth_access` grants for groups and individual
users — expressive enough for private and hidden forums, with no notion of
a role.

![phpBB 2.0.6 forum index](phpbb2-2.0.6-index-guest.jpg)
*phpBB 2.0.6 (2003).*

![phpBB 2.0.11 forum index](phpbb2-2.0.11-index-guest.jpg)
*phpBB 2.0.11 (2004): visual confirmation in core.*

![phpBB 2.0.17 forum index](phpbb2-2.0.17-index-guest.jpg)
*phpBB 2.0.17 (2005).*

![phpBB 2.0.19 forum index](phpbb2-2.0.19-index-guest.jpg)
*phpBB 2.0.19 (2005): autologin keys and login throttling.*

![phpBB 2.0.23 forum index](phpbb2-2.0.23-index-guest.jpg)
*phpBB 2.0.23 (2008), the final 2.0.x.*

![phpBB 2.0.23 topic with BBCode](phpbb2-2.0.23-viewtopic-bbcode.jpg)
*phpBB 2.0.23 topic. Six years on, the rendering is nearly identical to 2.0.0.*

Private messages live in a pair of tables with a six-state type column
covering inbox, sentbox, outbox and savebox, read and unread. There are no
folders, no rules and no attachments in core — attachments were a popular
MOD, which is exactly the sort of thing that makes real-world phpBB 2 dumps
diverge from the stock schema.

![phpBB 2.0.23 private message inbox](phpbb2-2.0.23-pm-inbox.jpg)
*phpBB 2.0.23 private messages.*

![phpBB 2.0.23 administration panel](phpbb2-2.0.23-admin-panel.jpg)
*phpBB 2.0.23 administration panel, frames and all.*

One trap worth recording: in 2.0.0 the session ban check references an
undefined email field, so a banlist row with an empty (rather than NULL)
`ban_email` bans everybody at login. Fixtures that only test the happy path
will never find that.

## phpBB 3: roles, ACLs and three text formats

phpBB 3.0 (2007) was a rewrite in all but name: subforums, global
announcements, custom profile fields, custom BBCodes, attachments in core,
and a full access-control system with roles that can be assigned per forum,
per group and per user, with yes/no/never semantics. That ACL model is the
single biggest conceptual jump in this survey; converting permissions
*into* it is easy, converting *out of* it without losing "never" is not.

![phpBB 3.0.14 forum index](phpbb3-3.0.14-index-guest.jpg)
*phpBB 3.0.14, prosilver.*

![phpBB 3.0.14 topic with BBCode](phpbb3-3.0.14-viewtopic-bbcode.jpg)
*phpBB 3.0 topic: BBCode stored with a uid and a bitfield of which tags were used.*

![phpBB 3.1.12 forum index](phpbb3-3.1.12-index-guest.jpg)
*phpBB 3.1.12: responsive prosilver, notifications in the database, soft delete.*

![phpBB 3.2.11 forum index](phpbb3-3.2.11-index-guest.jpg)
*phpBB 3.2.11: post text is now stored as s9e TextFormatter XML.*

![phpBB 3.3.20 forum index](phpbb3-3.3.20-index-guest.jpg)
*phpBB 3.3.20, the current line.*

![phpBB 3.3.20 topic with BBCode](phpbb3-3.3.20-viewtopic-bbcode.jpg)
*phpBB 3.3 topic.*

Across 3.0 to 3.3 the stored form of a post changes from uid/bitfield
BBCode to s9e XML, and password hashing moves from phpass to bcrypt to
Argon2id. Any tool that renders or migrates posts has to handle all of
those, plus the fact that the XML form is a parse tree, not markup you can
regex your way through.

![phpBB 3.3.20 private message inbox](phpbb3-3.3.20-pm-inbox.jpg)
*phpBB 3.3 private messages: user-defined folders and rules.*

![phpBB 3.3.20 administration control panel](phpbb3-3.3.20-acp.jpg)
*phpBB 3.3 administration control panel.*

## MyBB: templates in the database

MyBB is the closest thing to a vBulletin-shaped free forum: primary plus
additional usergroups, per-forum permissions, reputation and warnings,
thread prefixes, and — the interesting part for a data tool — themes and
templates stored in the database, so a dump can contain the entire
presentation layer. Customisation in the fixture (a recoloured theme) is
therefore entirely in the SQL.

![MyBB 1.6.18 forum index](mybb-1.6.18-index-guest.jpg)
*MyBB 1.6.18, the last 1.6.*

![MyBB 1.6.18 topic with MyCode](mybb-1.6.18-topic-bbcode.jpg)
*MyBB 1.6 topic: MyCode is stored as typed, parsed on display.*

![MyBB 1.8.41 forum index](mybb-1.8.41-index-guest.jpg)
*MyBB 1.8.41: responsive theme and alerts.*

![MyBB 1.8.41 topic with MyCode](mybb-1.8.41-topic-bbcode.jpg)
*MyBB 1.8 topic.*

![MyBB 1.8.41 private message inbox](mybb-1.8.41-pm-inbox.jpg)
*MyBB 1.8 private messages, with folders and labels.*

![MyBB 1.8.41 administration panel](mybb-1.8.41-admin-panel.jpg)
*MyBB 1.8 administration panel.*

## SMF: membergroups and boards

Simple Machines Forum models permissions as membergroups with board-level
permission sets, and adds things the others treat as optional: a calendar,
karma in 2.0 replaced by likes and alerts in 2.1, and paid subscriptions.
Its post storage is plain BBCode, which makes it the easiest of the set to
convert from — the difficulty is all in the permission sets.

![SMF 2.0.19 forum index](smf-2.0.19-index-guest.jpg)
*SMF 2.0.19, the last 2.0.*

![SMF 2.0.19 topic with BBCode](smf-2.0.19-topic-bbcode.jpg)
*SMF 2.0 topic.*

![SMF 2.1.8 forum index](smf-2.1.8-index-guest.jpg)
*SMF 2.1.8: responsive Curve2 theme, alerts and likes.*

![SMF 2.1.8 topic with BBCode](smf-2.1.8-topic-bbcode.jpg)
*SMF 2.1 topic.*

![SMF 2.1.8 private message inbox](smf-2.1.8-pm-inbox.jpg)
*SMF 2.1 personal messages, with labels and rules.*

![SMF 2.1.8 administration panel](smf-2.1.8-admin-panel.jpg)
*SMF 2.1 administration panel.*

## FluxBB and PunBB: the minimalists

PunBB and its fork FluxBB are the counter-argument to everything above:
fast, small, and deliberately missing private messages, polls, subforums
and attachments in core. Their schemas are correspondingly small, and a
converter that assumes every forum has PMs will fall over here. FluxBB
also dropped the post-count ranks PunBB had.

![PunBB 1.4.6 forum index](punbb-1.4.6-index-guest.jpg)
*PunBB 1.4.6, the final PunBB.*

![PunBB 1.4.6 topic with BBCode](punbb-1.4.6-viewtopic-bbcode.jpg)
*PunBB topic.*

![FluxBB 1.5.11 forum index](fluxbb-1.5.11-index-guest.jpg)
*FluxBB 1.5.11, the final FluxBB.*

![FluxBB 1.5.11 topic with BBCode](fluxbb-1.5.11-viewtopic-bbcode.jpg)
*FluxBB topic.*

## bbPress: a forum as WordPress post types

bbPress takes the opposite approach to a standalone schema: forums, topics
and replies are WordPress custom post types, users and roles are
WordPress's, and the dump includes all the WordPress tables. There is no
BBCode (posts are HTML), no signatures or ranks in core, and forum roles
are layered over WordPress roles. It is a useful reminder that "forum
data" sometimes means "rows in someone else's CMS".

![bbPress 2.6.26 forums index](bbpress-2.6.26-index-guest.jpg)
*bbPress 2.6.26 on WordPress, forums index.*

![bbPress 2.6.26 forum](bbpress-2.6.26-forum-general.jpg)
*bbPress forum view.*

![bbPress 2.6.26 topic](bbpress-2.6.26-topic.jpg)
*bbPress topic: HTML content, favourites and subscriptions, no BBCode.*

## The comparison that matters

| Feature | phpBB 2 | phpBB 3 | MyBB | SMF | FluxBB/PunBB | bbPress |
| --- | --- | --- | --- | --- | --- | --- |
| Permission model | per-forum auth level + grants | ACL roles, yes/no/never | usergroups + forum perms | membergroups + board perms | groups + forum perms | WP roles × forum roles |
| Subforums | no | yes | yes | yes | no | yes |
| Private messages | 6-state type | folders + rules | folders + labels | labels + rules | no | no |
| Polls | yes | yes | yes | yes | no | no |
| Attachments in core | no (MOD) | yes | yes | yes | no | media library |
| Post text storage | `[b:uid]` first-pass | uid/bitfield, then s9e XML | MyCode as typed | BBCode as typed | BBCode as typed | HTML |
| Custom profile fields | no | yes | yes | yes | no | user meta |
| Search index in DB | wordlist/wordmatch | native tables | subject index | subject index | words/matches | none |
| Style in database | themes table | 3.0 yes, 3.1+ files | themes + templates | theme settings | files + config | WP options |
| Password hashing | MD5 | phpass → bcrypt → Argon2id | salted MD5 | SHA1, then bcrypt | SHA1 | WordPress |

Three lessons for any tool working across these:

1. **Version is not a detail.** Within phpBB 2.0.x alone there are at
   least five schema states, and phpBB 3 changes both text storage and
   password hashing across its minor lines. Detect the schema from the
   dump, not from a version string someone typed.
2. **Permissions are the hard part, not posts.** Posts convert with a
   parser per storage format. Permissions range from a single integer per
   forum to a tri-state ACL, and the lossy direction is always towards
   the simpler model — decide explicitly what "never" becomes.
3. **Absent features are data too.** No PM tables, no poll tables and no
   attachment tables are legitimate states. A tool that treats a missing
   table as corruption will misread every FluxBB, PunBB and bbPress forum
   it meets.

The fixtures themselves — populated SQL dumps and the full screenshot set
for all seventeen installs — are the test corpus behind this survey. The
screenshots above are a curated subset; each install has fifteen,
covering guest and logged-in index, forum, topic, poll and private
messages where core, member list, profile, groups, search, a private
moderators forum, the admin panel, and portrait index and topic views.
