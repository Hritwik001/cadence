describe('Cadence — 50,000-Issue Enterprise Cloud Workboard E2E', () => {
  it('hydrates 50,000 issues with <120 mounted DOM nodes, executes JQL worker search, rolls back simulated API failures, and persists across reload', () => {
    cy.visit('/');

    // 0. Land on the Executive Welcome Portal, select an engineer persona, and enter workspace
    cy.get('[data-testid="welcome-portal"]', { timeout: 15000 }).should('be.visible');
    cy.get('[data-testid="welcome-persona-Ananya Rao"]').click();
    cy.get('[data-testid="enter-workspace-button"]').click();

    // 1. Wait for React mount + 50,000-issue IndexedDB seed & Web Worker hydration
    cy.get('[data-testid="kanban-board-view"]', { timeout: 30000 }).should('be.visible');

    // Assert sum of all 4 column counts equals 50,000+ issues while mounted card DOM nodes stay < 120
    const statuses = ['backlog', 'in_progress', 'in_review', 'done'] as const;
    let totalCount = 0;

    cy.wrap(statuses)
      .each((status) => {
        cy.get(`[data-testid="column-count-${status}"]`)
          .invoke('text')
          .then((text) => {
            const parsed = Number(text.replace(/,/g, '').trim());
            expect(parsed).to.be.greaterThan(0);
            totalCount += parsed;
          });
      })
      .then(() => {
        expect(totalCount).to.be.at.least(50000);
      });

    cy.get('[data-issue-card]').should((cards) => {
      expect(cards.length).to.be.greaterThan(0);
      expect(cards.length).to.be.lessThan(120);
    });

    // 2. Off-main-thread Web Worker JQL + free-text search & Board <-> Table switching
    cy.get('[data-testid="global-search-input"]').clear().type('priority:P0 memory');

    cy.get('[data-testid="column-count-backlog"]').should((el) => {
      const count = Number(el.text().replace(/,/g, '').trim());
      expect(count).to.be.lessThan(2000);
    });

    cy.get('[data-testid="view-switch-table"]').click();
    cy.get('[data-testid="virtualized-table-view"]').should('be.visible');
    cy.get('[data-issue-row]').should((rows) => {
      expect(rows.length).to.be.greaterThan(0);
      expect(rows.length).to.be.lessThan(120);
    });

    cy.get('[data-testid="reset-filters-button"]').click();
    cy.get('[data-testid="view-switch-board"]').click();
    cy.get('[data-testid="kanban-board-view"]').should('be.visible');

    // 3. Enable Simulate API Failure -> mutate status in Drawer -> verify rollback toast & state reversion
    cy.get('[data-testid="simulate-failure-switch"]').click();
    cy.get('[data-testid="simulate-failure-switch"]').should(
      'have.attr',
      'data-state',
      'checked',
    );

    cy.get('[data-testid="board-column-backlog"] [data-issue-card]')
      .first()
      .invoke('attr', 'data-issue-card')
      .then((targetKey) => {
        expect(targetKey).to.be.a('string');
        cy.get(`[data-testid="issue-card-${targetKey}"]`).click();

        cy.get('[data-testid="issue-detail-drawer"]').should('be.visible');
        cy.get('[data-testid="drawer-status-select"]').should('contain.text', 'Backlog');

        cy.get('[data-testid="drawer-status-select"]').click();
        cy.get('[data-testid="drawer-status-select-option-in_progress"]').click();

        // Rollback toast appears after ~320ms cloud failure and status reverts cleanly to Backlog
        cy.get('[data-testid="rollback-toast"]', { timeout: 10000 })
          .should('be.visible')
          .and('contain.text', `Sync failed — reverted ${targetKey} to Backlog`);

        cy.get('[data-testid="drawer-status-select"]').should('contain.text', 'Backlog');
        cy.get('[data-testid="close-drawer-button"]').click();
      });

    // 4. Disable Simulate API Failure -> Create new issue + update status -> Hard Reload -> Verify IndexedDB persistence
    cy.get('[data-testid="simulate-failure-switch"]').click();
    cy.get('[data-testid="simulate-failure-switch"]').should(
      'have.attr',
      'data-state',
      'unchecked',
    );

    const uniqueTitle = `E2E Persistent Issue ${Date.now()}`;
    cy.get('[data-testid="new-issue-button"]').click();
    cy.get('[data-testid="create-issue-modal"]').should('be.visible');
    cy.get('[data-testid="create-issue-title-input"]').type(uniqueTitle);
    cy.get('[data-testid="create-issue-submit-button"]').click();

    // Search for the newly created issue and move it to In Review via the drawer
    cy.get('[data-testid="global-search-input"]').clear().type(uniqueTitle);
    cy.get('[data-testid="board-column-backlog"] [data-issue-card]')
      .first()
      .should('contain.text', uniqueTitle)
      .click();

    cy.get('[data-testid="drawer-status-select"]').click();
    cy.get('[data-testid="drawer-status-select-option-in_review"]').click();
    cy.get('[data-testid="drawer-syncing-indicator"]', { timeout: 10000 }).should(
      'not.exist',
    );
    cy.get('[data-testid="close-drawer-button"]').click();

    // Perform full hard browser reload and assert IndexedDB durability
    cy.reload();
    cy.get('[data-testid="kanban-board-view"]', { timeout: 25000 }).should('be.visible');

    cy.get('[data-testid="global-search-input"]').clear().type(uniqueTitle);
    cy.get('[data-testid="board-column-in_review"] [data-issue-card]')
      .first()
      .should('be.visible')
      .and('contain.text', uniqueTitle);

    // 5. Verify v2.0 Multi-Page Enterprise Shell (My Issues Persona Cockpit, P0 War Room & Workspace Insights)
    cy.get('[data-testid="nav-page-my_issues"]').click();
    cy.get('[data-testid="my-issues-view"]').should('be.visible');

    cy.get('[data-testid="persona-switcher-trigger"]').click();
    cy.get('[data-testid="persona-option-Marcus Vance"]').click();
    cy.get('[data-testid="my-issues-view"]').should('contain.text', 'Marcus Vance');

    cy.get('[data-testid="nav-page-triage"]').click();
    cy.get('[data-testid="triage-war-room-view"]').should('be.visible');

    cy.get('[data-testid="nav-page-insights"]').click();
    cy.get('[data-testid="workspace-insights-view"]')
      .should('be.visible')
      .and('contain.text', 'Executive Workspace Insights');

    // 6. Verify Mobile Viewport (390x844 iPhone) Responsive Navigation Drawer & Bottom Tab Bar
    cy.viewport(390, 844);
    cy.get('[data-testid="mobile-bottom-nav"]').should('be.visible');
    cy.get('[data-testid="mobile-menu-button"]').should('be.visible').click();
    cy.get('[data-testid="mobile-nav-drawer"]').should('be.visible');
    cy.contains('[data-testid="mobile-nav-drawer"] button', 'Workboard').click();
    cy.get('[data-testid="kanban-board-view"]').should('be.visible');
  });
});
