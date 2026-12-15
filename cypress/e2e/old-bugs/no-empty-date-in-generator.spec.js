import { isOn, skipOn } from '@cypress/skip-test';
/*
 * In #507, we noticed that an empty date in the generator causes an error in 'My requests' as parsing the empty date
 * will fail.
 */

describe('Requests without a date should not be allowed', () => {
    it('starts with the local date just before midnight', () => {
        skipOn(isOn('production'));

        cy.clock(new Date(2024, 11, 31, 23, 59).getTime(), ['Date']);
        cy.visit('/g');
        cy.contains('Information block').click();
        cy.get('#request-date').should('have.value', '2024-12-31');
    });

    it('Deleting the date should reset to today', () => {
        skipOn(isOn('production'));

        cy.clock(new Date(2025, 0, 1, 0, 1).getTime(), ['Date']);
        cy.visit('/g');

        cy.contains('Information block').click();
        cy.get('#request-date').should('have.value', '2025-01-01').clear();
        cy.get('#request-date').blur();
        cy.get('#request-date').should('have.value', '2025-01-01');

        cy.contains('Send email').click();
        cy.get('.dropdown-container').contains('Copy text manually').should('be.visible');
        cy.contains('Copy text manually').click({ force: true });

        cy.get('#reference')
            .invoke('val')
            .then((reference) => {
                cy.window()
                    .then((win) => {
                        const store = win.getProceedingsStore();
                        expect(store._hasHydrated, 'Store should be hydrated').to.be.equal(true);
                        return store.proceedings[reference].messages[`${reference}-00`];
                    })
                    .then((i) => expect(i.date.toISOString().substring(0, 10)).to.equal('2025-01-01'))
                    .then(() => {
                        cy.visit('/my-requests');

                        cy.contains(reference);
                        cy.get('#error-modal').should('not.exist');
                    });
            });
    });
});
