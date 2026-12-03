Delayed focus moves
===================

Some focus moves happen some time after the user action which asked
for them, for example:

* After adding a script, focus goes to the new script's editor, but
  only once every script editor has been laid out (the "pending cursor
  warp", ``PendingCursorWarp``).
* After a modal dialog closes, focus goes to the relevant item, after
  a ``setTimeout()`` to let the IDE re-render (``scheduleFocusFun()``
  in ``focus-steering.ts``).
* A request to focus a focus-group which has not been rendered yet
  waits until it is (``setPendingKey()`` in ``GroupedFocusManager``).
* A request to focus part of the UI waits until that part is rendered,
  which might be after its content has been fetched (``requestFocus()``
  and ``MaybeSeizeFocus``).
* After a build, focus goes to the stage or the editor.
* After reordering costumes or sounds, which involves a database
  write, focus follows the moved item.

By the time the delayed move happens, the user might have moved on,
e.g., by clicking somewhere else or opening another modal dialog.
Moving focus then would take it away from where they now are, and any
keys they are typing would go to the wrong place.

To avoid this, the app counts user interactions, meaning
``pointerdown`` and ``keydown`` events anywhere in the window
(``UserInteractionMonitor`` in ``user-interaction-count.ts``).  A
delayed focus move creates a ``FocusRequestGuard`` when it is
requested, via
``UserInteractionMonitor.instance().newFocusRequestGuard()``, and
checks the guard's
``stillWanted()`` just before moving focus.  If the user has
interacted in between, the move is dropped.  A request which is stored
until it can be acted on keeps its guard alongside it.

Some details:

* ``pointerup`` and ``keyup`` events are not counted, because the
  gesture which requests a focus move often finishes after the request
  is made.  For example, Enter on an "OK" button submits on
  ``keydown``, and Space activates a button on ``keyup``.
* The listeners are in the capture phase on the window, so the count
  goes up before the app's own handlers for the same event run.  A
  request made by such a handler therefore sees a count which already
  includes that event.
* Comparing the focused element (moving focus only if it hasn't
  changed since the request) does not work.  For example, after adding
  a script, focus moves to the new script's container straight away,
  before the delayed move into its editor.
* When a reorder's focus move is dropped, the focus-group bookmark
  still moves with the reordered item.

When adding a new delayed focus move, use a ``FocusRequestGuard``.
