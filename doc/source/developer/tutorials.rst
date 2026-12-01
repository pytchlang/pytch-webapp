Tutorials
=========

There are two kinds of tutorial, corresponding to the two kinds of
Pytch projects: ``"flat"`` tutorials, where the learner builds up one
big flat Python program, and ``"per-method"`` tutorials (also called
*lessons*, or “jr”, or “script-by-script” tutorials in the code),
where the learner builds a program as a structured collection of
sprites and scripts.  This page mostly describes flat tutorials.  A
script-by-script tutorial is followed via linked content of kind
``"jr-tutorial"``; its content is shown in the IDE's *lesson* activity
tab.

A tutorial arrives as a lump of HTML, where each chapters is its own
``DIV`` within a top-level ``DIV``.  The first 'chapter' is the *front
matter*, which contains the introduction and usually a marker for
where a '*Try the project!*' button should be placed.  [In future, we
might change this representation to JSON or similar, because the
current arrangement requires jumping through a few hoops to get it
into the React world.]

The webapp records which tutorial (if any) a given project is
*tracking*.  The information stored is the *slug* of the tutorial and
the current chapter index.  When such a project is made active, the
actual tutorial content is loaded from the backend, as identified by
the slug.  [In future, a more formal identifier might be used instead
of this slug.]


List of available tutorials
---------------------------

On first presentation of the tutorials list, a ``tutorial-index.html``
file is fetched.  The base URL is controlled by the environment
variable ``VITE_TUTORIALS_BASE`` and is different for development
vs production deployments.

That HTML file contains one ``DIV`` of class ``tutorial-summary`` per
available tutorial, which contains various pieces of metadata as well
as the actual content of the summary, usually including reference to a
screenshot.

Each tutorial is written in one language, given by the ``language``
property of its metadata.  A tutorial can be translated into other
languages, and each translation is itself a tutorial, with its own
slug.  An original tutorial and its translations form a *translation
group*: all tutorials in the group have the same value for the
``tutorialId`` property of their metadata.  The list shows one
tutorial from each translation group: the one whose language is most
preferred given the user's UI language.  The user can also restrict
the list to tutorials written in the UI language, which omits any
translation group with no tutorial in that language.  See
``tutorial-languages.ts``.


Active project's tracked tutorial
---------------------------------

A ``"flat"`` project follows a tutorial by having it as its
:doc:`linked content <linked-content>`, of kind ``"flat-tutorial"``,
which has the tutorial's slug (as ``name``) and an
``interactionState`` containing the *active chapter index*.  Once the
tutorial has been loaded, the
``activeProject.linkedContentLoadingState`` has its *content* as well
as a copy of the ``interactionState``.

The chapter index is initialised when loading a project, updated as
the user navigates through the tutorial, and saved to the IndexedDB
store automatically whenever it changes, independently of saving the
code.  It is also set by the live-reload mechanism; see next.


Live-reload (for tutorial developers)
-------------------------------------

When using the live-reload facility, the lump of HTML is sent over the
web-socket to the browser, rather than the browser requesting it.
From there, the processing is mostly the same.  One difference is that
the in-development HTML can contain a marker signifying which chapter
is currently being worked on, and the webapp selects that chapter, and
sets the content of the code editor to be the code as of the most
recent commit mentioned strictly before the start of that chapter.

Script-by-script tutorials are also live-reloaded, but only their
content is replaced; the code is not changed.  See
``handleLiveReloadMessage()``.
