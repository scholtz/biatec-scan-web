import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { ADDRESS_APP_ID_REDIRECT, APPLICATION_ROUTE_PATH, TAB_KEYS } from "./applicationTabs";

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: APPLICATION_ROUTE_PATH, name: "ApplicationDetails", component: { render: () => null } },
    ADDRESS_APP_ID_REDIRECT,
    { path: "/address/:address", name: "AddressDetails", component: { render: () => null } },
  ],
});

describe("application tab route", () => {
  it("matches the bare URL with no tab", () => {
    const r = router.resolve("/application/123");
    expect(r.name).toBe("ApplicationDetails");
    expect(r.params.tab).toBeFalsy();
  });

  it.each(TAB_KEYS)("matches /application/123/%s", (tab) => {
    const r = router.resolve(`/application/123/${tab}`);
    expect(r.name).toBe("ApplicationDetails");
    expect(r.params.tab).toBe(tab);
  });

  it("does not match unknown tabs", () => {
    expect(router.resolve("/application/123/nope").name).toBeUndefined();
  });

  it("builds URLs, omitting the tab segment when undefined", () => {
    expect(router.resolve({ name: "ApplicationDetails", params: { appId: "1" } }).path).toBe("/application/1");
    expect(
      router.resolve({ name: "ApplicationDetails", params: { appId: "1", tab: "boxes" } }).path,
    ).toBe("/application/1/boxes");
  });
});

describe("numeric /address/ redirect", () => {
  it.each([
    ["/address/3725020876", "/application/3725020876"],
    ["/address/3725020876/", "/application/3725020876"],
    ["/address/3725020876?a=1#x", "/application/3725020876?a=1#x"],
  ])("redirects %s to %s", async (from, to) => {
    await router.push(from);
    expect(router.currentRoute.value.name).toBe("ApplicationDetails");
    expect(router.currentRoute.value.fullPath).toBe(to);
  });

  it.each([
    "AWALLETCPHQPJGCZ6AHLIFPHWBHUEHQ7VBYJVVGQRRY4MEIGWUBKCQYP4Y",
    "2".repeat(58),
    "123abc",
  ])("leaves /address/%s on the address page", async (address) => {
    await router.push(`/address/${address}`);
    expect(router.currentRoute.value.name).toBe("AddressDetails");
    expect(router.currentRoute.value.params.address).toBe(address);
  });
});
