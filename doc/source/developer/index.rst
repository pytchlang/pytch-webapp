Webapp (developer guide)
========================

The webapp is a *React* (v19) app, using *Easy-Peasy* (v6) for state
maintenance.  We use *Bootstrap* (v5) for UI primitives such as buttons.
Routing is done with *react-router*.  Testing is done with *Cypress*.

On-device storage of user projects is done with an *IndexedDB* instance,
accessed via *Dexie.js*.


Top-level routes
----------------

The main user-visible “modes” of the webapp are as follows.  As well
as the below, there are some unlinked routes, intended to be sent as
links to interested parties:

* suggesting a particular tutorial (``suggested-tutorial/``,
  ``suggested-tutorial-demo/``);
* suggesting a particular demo (``suggested-demo/``);
* starting a tutorial at a particular chapter
  (``tutorial-checkpoint/``);
* playing a demo full-screen without the IDE (``play-demo/``);
* creating a project from a lesson specimen (``lesson/``; see
  :doc:`linked-content`).

See code for details on these.

Welcome / home page
~~~~~~~~~~~~~~~~~~~

Overview of the app and the research project.  Some hand-chosen
“featured projects”.

Project list
~~~~~~~~~~~~

Queries the IndexedDB instance for the projects stored on the user’s
device, lists them, allows renaming or deleting (also in bulk).  Main
use-case is to open a particular project in the IDE.

Tutorial list
~~~~~~~~~~~~~

Lists the available self-paced tutorials, allowing the user to try the
finished version of each one, or set up a project which tracks that
tutorial, showing them the chapters of text, code diffs, etc.

Demos list
~~~~~~~~~~

Lists the “discoverable demos” from the demo catalogue, allowing the
user to search and filter them, and to create a project from one.
Such a project has the demo as its :doc:`linked content
<linked-content>`.

Integrated development environment
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The main component of the app.  Allows the user to work with a
particular one of their projects.  User can edit code, manage project
assets (images and sounds), and run their program.

The same layout (``IDELayout``) is used for both kinds of program,
``"flat"`` and script-by-script (``"per-method"``), with some of its
parts depending on the program kind.  From left to right, it contains:
the activity bar and its content; the editor, with the information
panel below it; the stage and its controls, with the project's assets
(flat) or actors (per-method) below.  The user can also open a
full-screen mode, containing just the stage and its controls.

Editor
^^^^^^

For a flat program, a single editor (``CodeEditor``) for the whole
program.  For a per-method program, the properties of the selected
actor (``ActorProperties``): tabs for its scripts, costumes or
backdrops, and sounds, with one editor per script.  The editors are
based on the Ace editor, augmented with custom completions and some
other keyboard commands.

Stage and controls
^^^^^^^^^^^^^^^^^^

Contains an HTML Canvas where the running project is rendered.
Speech bubbles and attribute watchers are HTML elements layered over
the canvas.  The speech-bubble layer (``#pytch-speech-bubbles``) is
the focusable “stage”: it receives the key presses which are passed
to the running project.  For screen readers, it has role
``application`` (so key presses are passed through rather than being
taken as navigation commands) and the accessible name “Your Pytch
project”.

Below the stage is the panel (``QuestionInputPanel``) where the user
answers a question asked by ``ask_and_wait()``.  It appears when the
VM reports a live question (see the VM’s :doc:`integration docs
</vm/developer/integration-with-client>`), and its input takes focus
when it appears.  The question’s prompt is shown in the panel only if
it is not in a speech bubble on the stage.  This is re-computed every
frame, because the bubble can go away and come back while the question
is waiting.  The input is named by the prompt’s text, wherever the
prompt is shown, or by a generic “Your answer” if the prompt is blank.
The speech bubble of the live question is highlighted.  Focus returns
to the stage when the user submits an answer, or if the VM withdraws
the question while focus is in the panel.

Information panel
^^^^^^^^^^^^^^^^^

A collapsible tabbed panel (``InfoPanel``), with tabs for: output
printed by user programs; errors raised by user programs.

Activity bar
^^^^^^^^^^^^

A column of tabs at the left, each of which shows its content
(``ActivityContent``) in a collapsible pane: the help sidebar;
keyboard-navigation help; a language chooser.  If the project has
:doc:`linked content <linked-content>`, there is also a tab for that
content: the self-paced tutorial or lesson the project is following;
the supporting content for a demo; brief information about the
specimen.


Individual aspects of design
----------------------------

Not everything is covered here, but the details below might be useful
if you're working on the affected areas.

The interaction between the Skulpt Python runtime and the webapp is
:doc:`outlined within the VM developer docs
</vm/developer/integration-with-client>`.

.. toctree::
   :maxdepth: 1

   environment-variables
   tutorials
   testing
   zipfile-format
   google-drive
   assets-library
   content-hashes
   linked-content
   i18n
   error-reporting
   delayed-focus-moves
