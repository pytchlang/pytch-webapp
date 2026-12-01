Reporting errors to the user
============================

There are, broadly, two situations where errors can occur:

* While attempting to build the project ("build time")

* While running the project ("run time")

Both kinds of errors are reported to the user via individual cards in
the "Errors" tab of the "Information panel".


Build-time errors
-----------------

The most common kind of build-time error is a syntax error.  If the
build process reports a syntax error, the user's program is then
passed through TigerPython, which produces more helpful error
messages, and can report multiple syntax errors in the same build.
See ``import_with_auto_configure()`` and the class
``TigerPythonSyntaxAnalysis`` in ``pytchsupport.js``.

Errors such as divide-by-zero which occur while building and executing
the top-level program are also treated as "build-time" errors, because
from the user's point of view, such errors also prevent their program
from even starting to run.

A build-time error can occur in one of three "phases":

* ``"import"`` for syntax errors or run-time errors while running the
  top-level code;

* ``"create-project"`` for run-time errors thrown during construction
  of the ``Project`` object; this should not happen under normal
  usage, but can if the user creates a ``"flat"`` project and manually
  replaces the ``Project`` class's ``__init__()`` or ``__new__()``
  magic methods;

* ``"register-actor"`` for errors registering a Sprite or Stage class
  with the project object; under ``"per-method"`` projects this should
  not happen; under ``"flat"`` projects, it can happen if the user,
  e.g., includes a filename in a Sprite's ``Costumes`` array which
  does not refer to an asset of their project.

Build-time errors are given in the ``BuildOutcome`` object (when that
outcome is in fact of type ``BuildFailure``) as the return value from
``build()``.


Run-time errors
---------------

Common examples include a Sprite attempting to switch to a costume
which doesn't exist, calling a method with the wrong arguments, and
attempting to call a non-existent (often just misspelled) method.
More exotic errors, which typical users are unlikely to come across,
include a variable-watcher for a property whose getter throws an
error.


Error data-flow
---------------

The ``build()`` function (in ``skulpt-connection/build.ts``)
configures Skulpt to set the Pytch-specific ``on_exception``
configuration value to the passed-in ``handleError`` callback
function.  Within the VM, the ``on_exception`` callback is used as
follows.

Two situations within ``Thread.one_frame()`` call ``on_exception``:

* if a running thread throws an error within Python code; or if a
  "system call" threw an error which was deferred until the waiting
  thread next ran; or

* if Skulpt returned a suspension of non-Pytch type; this case is not
  one which a typical user should encounter.

In both cases, ``one_frame()`` calls ``on_exception`` with the actual
error object and also an "error context" object, which includes
information such as which object was running the thread because of
what event; see below.

Two situations within ``Project.rendering_instructions()`` call
``on_exception``:

* if an instance of an actor throws an error in its
  ``rendering_instructions()``; this should not happen under normal
  usage, but can happen if, e.g., a user deliberately sets a Sprite's
  ``_appearance_index`` to an out-of-range value;

* if a variable-watcher throws an error while trying to get the value
  of the watched attribute; again, this should not normally happen,
  but it can if a user writes a property whose getter throws an error.

Within the VM, an error within a thread causes that thread to halt in
state ``RAISED_EXCEPTION``, which ``Project.one_frame()`` notices and
halts all threads, stops all sounds, etc.

The ``IActiveProject.build()`` thunk provides a function
``recordError()`` which calls the action ``IErrorReportList.append()``
and also forces a switch to the error tab of the information panel.
That thunk also uses ``recordError()`` to handle any build-time
errors.

The action ``IErrorReportList.append()`` just appends an object
holding the given error and its context to the model state slot array
``IErrorReportList.errors``.  It is possible for more than one error
to be generated within a single ``one_frame()`` call, in which case
``IErrorReportList.errors`` will contain multiple elements.  The
``errors`` array is cleared at the start of the build process.  It is
impossible for the ``errors`` array to contain a mixture of build and
run-time errors, because if the build process results in an error, no
Pytch threads ever run.

Back in the webapp, each element of ``IErrorReportList.errors``
renders as an ``<ErrorReport>`` component.  This attempts to interpret
the Python exception object and the VM-provided error context in a way
which is helpful to the user.  See that component for the details.

The general structure is shared between ``"per-method"`` and
``"flat"`` projects, but there are some differences in the details,
which the code handles using a React context of type
``ErrorReportComponents``.  For example, mapping the Python code
location information (line/column) back to the user's point of view
needs to take account of the individual scripts for ``"per-method"``
programs.

If an error occurs in full-screen mode, the webapp is forced back to
the IDE layout.  If an error occurs when playing a demo in
"standalone" mode, a short generic error message is shown.


Error contexts
--------------

To allow more helpful error reporting, the code has the concept of a
"context" giving more information about how the Python-level exception
arose.  There are various kinds of error context:

* ``"build"`` for an error during compilation and top-level code
  execution (context constructed in the ``IActiveProject.build()``
  thunk);

* ``"one_frame"`` for an error while a thread was running for a frame
  (context constructed by VM);

* ``"render"`` for an error during computation of the rendering
  instructions (context constructed by VM);

* ``"attribute-watcher"`` for an error while finding the value of a
  variable to be displayed in a watcher (context constructed by VM).

Further information is then provided according to kind.  See code in
the ``<ErrorIntro>`` component for details.
