const assert = require("node:assert/strict");
const test = require("node:test");
const User = require("../models/user");
const { isAdmin } = require("../middleware");
const aiAdminRouter = require("../routes/aiAdmin");

function makeRequest({ authenticated, role }) {
    const request = {
        originalUrl: "/ai/review",
        session: {},
        flashes: [],
        isAuthenticated: () => authenticated,
        flash: (...args) => request.flashes.push(args),
        user: role ? { role } : undefined,
    };
    const response = {
        redirectPath: null,
        redirect(path) {
            this.redirectPath = path;
            return this;
        },
    };
    return { request, response };
}

test("existing and newly registered users default to non-admin", () => {
    const user = new User({ email: "user@example.test", username: "user" });
    assert.equal(User.schema.path("role").defaultValue, "user");
    assert.deepEqual(User.schema.path("role").enumValues, ["user", "admin"]);
    assert.equal(user.role, "user");
});

test("admin middleware requires authentication and an explicit admin role", () => {
    const unauthenticated = makeRequest({ authenticated: false });
    let unauthenticatedNextCalled = false;
    isAdmin(unauthenticated.request, unauthenticated.response, () => {
        unauthenticatedNextCalled = true;
    });
    assert.equal(unauthenticated.response.redirectPath, "/login");
    assert.equal(unauthenticated.request.session.redirectUrl, "/ai/review");
    assert.equal(unauthenticatedNextCalled, false);

    const ordinaryUser = makeRequest({ authenticated: true, role: "user" });
    let userNextCalled = false;
    isAdmin(ordinaryUser.request, ordinaryUser.response, () => {
        userNextCalled = true;
    });
    assert.equal(ordinaryUser.response.redirectPath, "/listings");
    assert.equal(userNextCalled, false);

    const administrator = makeRequest({ authenticated: true, role: "admin" });
    let adminNextCalled = false;
    isAdmin(administrator.request, administrator.response, () => {
        adminNextCalled = true;
    });
    assert.equal(adminNextCalled, true);
});

test("all AI review routes are mounted behind the admin-only middleware", () => {
    assert.equal(aiAdminRouter.stack[0].handle, isAdmin);
});
