Testing
=======

Unit tests
----------

A few portions of the codebase have unit tests.  You can launch a
process which runs these tests, watching for changes and re-running,
using the command

.. code-block:: shell

   npm run mocha


Integration tests
-----------------

These are performed using `Cypress <https://www.cypress.io/>`_.  Once
a :ref:`local development server<local_development_server>` is
running, the Cypress UI can be launched with:

.. code-block:: shell

   ./node_modules/.bin/cypress open

By default Cypress looks for the server at ``localhost:3000``, which
is where the Vite development server (``npm run dev``) listens.

Note that you will also need some supporting local webservers running
for the Cypress tests:

* **Skulpt files** must be available at ``localhost:8124``.

* **Tutorial files** must be available at ``localhost:8125``.

* **Media library files** must be available at ``localhost:8127``.

All of these webservers, as well as the webapp itself, are launched
(in a ``tmux`` session) by the ``dev-server.sh`` script within the
``pytch-build`` repo.

Demo zipfiles, the discoverable-demos catalogue, and lesson specimens
are not fetched from a server during the tests.  Instead, the tests
use ``cy.intercept()`` to serve them from files under
``cypress/fixtures``.

To run all the tests headless from the command line, in parallel, use

.. code-block:: shell

   CY_PARALLEL_N_THREADS=8 npm run cy:parallel

(The number of threads defaults to 8 if ``CY_PARALLEL_N_THREADS`` is
not set.)


.. _testing_zipfile_with_Cypress:

Testing a deployment zipfile
----------------------------

To test a :ref:`deployment zipfile<making_deployment_zipfile>`, the
base URL for Cypress to use for testing can be overridden on the
command line.  For example, if you are using the provided
:ref:`Docker-based mechanism for serving a deployment
zipfile<testing_deployment_zipfile>`, then a command along the lines
of

.. code-block:: shell

   CYPRESS_BASE_URL=http://localhost:5888/beta/g112233445566/app/ ./node_modules/.bin/cypress open

will launch the interactive Cypress UI, and

.. code-block:: shell

   CYPRESS_BASE_URL=http://localhost:5888/beta/g112233445566/app/ ./node_modules/.bin/cypress run

will run the Cypress tests in headless mode from the command line.
The ``CYPRESS_BASE_URL`` setting works in the same way with
``npm run cy:parallel``.

For copy/paste convenience, an example ``cy:parallel`` command-line
with the correct ``CYPRESS_BASE_URL`` is written to stdout by the
``serve-zipfile.sh`` script, as outlined in the documentation for the
:ref:`Docker-based mechanism for serving a deployment
zipfile<testing_deployment_zipfile>`.
