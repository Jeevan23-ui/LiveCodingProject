"""Browser checks for the Learn dashboard, invoked by verify_workflow on isolated services."""
from pathlib import Path
import os


def check_learn(user_api, interview_api, password, output):
    from playwright.sync_api import expect, sync_playwright

    output = Path(output)
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE"))
        page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        # Optionally exercise a fresh production build before refreshing the web container.
        build = os.getenv("LEARN_BROWSER_BUILD")
        origin = "http://localhost:3000"
        if build:
            from urllib.parse import urlsplit
            root = Path(build).resolve()
            def serve_build(route):
                path = (root / urlsplit(route.request.url).path.lstrip("/")).resolve()
                if not path.is_relative_to(root):
                    return route.abort()
                route.fulfill(path=path if path.is_file() else root / "index.html")
            page.route(origin + "/**", serve_build)

        def proxy(route, prefix, target):
            url = target + route.request.url.split(prefix, 1)[1]
            route.fulfill(response=route.fetch(url=url))

        page.route("**/user-api/**", lambda route: proxy(route, "/user-api", user_api))
        page.route("**/interview-api/**", lambda route: proxy(route, "/interview-api", interview_api))
        page.goto(origin + "/register")
        page.get_by_label("Name", exact=True).fill("Browser Student")
        page.get_by_label("Email address").fill("browser@example.test")
        page.get_by_label("Password", exact=True).fill(password)
        page.get_by_role("button", name="Create account", exact=True).click()
        expect(page.get_by_role("heading", name="Sign in", exact=True)).to_be_visible()
        page.get_by_label("Email address").fill("browser@example.test")
        page.get_by_label("Password", exact=True).fill(password)
        page.get_by_role("button", name="Sign in", exact=True).click()
        page.get_by_role("link", name="Learn", exact=True).click()
        expect(page.get_by_role("link", name="Start learning")).to_be_visible()
        expect(page.locator(".learn-exercises")).to_have_count(13)
        assert page.locator(".learn-exercises a").evaluate_all(
            "(links) => new Set(links.map(link => link.pathname)).size") == 30
        assert page.locator(".learn-art").evaluate("(img) => img.complete && img.naturalWidth > 0")

        def capture(name):
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.screenshot(path=output / (name + ".png"), animations="disabled")

        capture("learn-desktop")
        page.get_by_role("link", name="Start lesson: Two pointers", exact=True).click()
        expect(page.get_by_role("heading", name="Two pointers")).to_be_visible()
        page.get_by_role("link", name="All technique lessons").click()
        page.get_by_role("link", name="Continue learning").click()
        page.get_by_label("At the middle V").check()
        page.get_by_role("button", name="Check answer").click()
        expect(page.get_by_text("1 of 1 correct.")).to_be_visible()
        page.get_by_role("button", name="Move the pointers", exact=False).click()
        page.get_by_role("button", name="Next step").click()
        expect(page.get_by_text("Decision 2 of 3")).to_be_visible()
        capture("two-pointers-trace")
        page.reload()
        expect(page.get_by_role("heading", name="Move the pointers")).to_be_visible()
        page.locator(".theme-control").click()
        page.set_viewport_size({"width": 390, "height": 844})
        capture("two-pointers-mobile-dark")
        page.set_viewport_size({"width": 1440, "height": 900})
        page.locator(".theme-control").click()
        page.get_by_role("button", name="Independent practice", exact=False).click()
        expect(page.locator(".stage-problems a")).to_have_count(4)
        page.get_by_role("link", name="All technique lessons").click()
        page.reload()
        expect(page.get_by_role("progressbar")).to_have_attribute("value", "0")
        page.locator(".theme-control").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        capture("learn-desktop-dark")
        page.set_viewport_size({"width": 390, "height": 844})
        capture("learn-mobile-dark")
        page.locator(".theme-control").click()
        capture("learn-mobile")
        from verify_expansion import COURSES
        for lesson in COURSES:
            page.goto(origin + "/learn/" + lesson)
            picker = page.get_by_role("combobox", name="Lesson stage", exact=True)
            expect(picker).to_be_visible()
            picker.select_option("trace")
            next_step = page.get_by_role("button", name="Next step", exact=True)
            expect(next_step).to_be_enabled()
            page.locator(".theme-control").click()
            next_step.click()
            expect(page.locator(".trace-decision")).to_contain_text("Decision 2 of")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if lesson in {"recursion", "greedy", "dynamic-programming"}:
                capture(lesson + "-mobile-dark")
            if lesson == "stacks":
                capture("stacks-mobile-dark")
            page.set_viewport_size({"width": 1440, "height": 900})
            page.locator(".theme-control").click()
            page.get_by_role("button", name="Play", exact=True).click()
            expect(page.locator(".trace-decision")).to_contain_text("Decision 3 of")
            page.get_by_role("button", name="Reset", exact=True).click()
            expect(next_step).to_be_enabled()
            if lesson == "sliding-window":
                page.get_by_role("combobox", name="Algorithm example").select_option("1")
                for _ in range(4):
                    next_step.click()
                capture("sliding-window-desktop")
            page.locator(".stage-nav ol button").nth(3).click()
            expect(page.get_by_label("Python walkthrough")).to_be_visible()
            page.reload()
            expect(page.get_by_label("Python walkthrough")).to_be_visible()
            if lesson in {"recursion", "greedy", "dynamic-programming"}:
                if lesson == "dynamic-programming":
                    page.get_by_role("combobox", name="Algorithm example").select_option("1")
                for _ in range(6):
                    next_step.click()
                capture(lesson + "-desktop")
            if lesson == "prefix-sum":
                while next_step.is_enabled():
                    next_step.click()
                capture("prefix-query-desktop")
            page.locator(".stage-nav ol button").nth(6).click()
            links = page.locator(".stage-problems a")
            expect(links.first).to_be_visible()
            assert all(link.startswith("/problems/") for link in links.evaluate_all(
                "(links) => links.map(link => link.pathname)"))
            page.set_viewport_size({"width": 390, "height": 844})
        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(origin + "/learn/recursion")
        page.locator(".stage-nav ol button").nth(3).click()
        expect(page.get_by_label("Python walkthrough")).to_be_visible()
        page.get_by_role("button", name="Log out").click()
        page.goto(origin + "/learn/recursion")
        expect(page.get_by_role("heading", name="Sign in")).to_be_visible()
        page.get_by_label("Email address").fill("browser@example.test")
        page.get_by_label("Password", exact=True).fill(password)
        page.get_by_role("button", name="Sign in", exact=True).click()
        expect(page.get_by_role("link", name="Learn", exact=True)).to_be_visible()
        page.goto(origin + "/learn/recursion")
        expect(page.get_by_label("Python walkthrough")).to_be_visible()
        import inspect
        from verify_expansion import alternate_sum

        def stage(index):
            page.locator(".stage-nav ol button").nth(index).click()
            expect(page.locator(".stage-number")).to_contain_text(f"Stage {index + 1} of")

        def check(answers, assessment=False):
            for index, answer in enumerate(answers):
                page.locator(".stage-check fieldset").nth(index).get_by_role("radio").nth(answer).check()
            page.get_by_role("button", name="Score assessment" if assessment else "Check answer", exact=True).click()
            expect(page.locator(".stage-check [role=status]")).to_contain_text("correct")

        def write_code(source):
            page.locator(".monaco-editor").first.click()
            page.wait_for_function("window.monaco?.editor.getEditors().some(editor => editor.hasTextFocus())")
            page.evaluate("source => window.monaco.editor.getEditors().find(editor => editor.hasTextFocus()).setValue(source)", source)
            page.wait_for_function("""source => [sessionStorage, localStorage].some(store =>
                Object.values(store).some(value => value.replaceAll('\\r', '').trimEnd() === source.trimEnd()))""", arg=source)

        for index, answers in enumerate(([1], [2, 0], [1], [0])):
            stage(index)
            check(answers)
        stage(4)
        write_code(inspect.getsource(alternate_sum))
        page.get_by_role("button", name="Run checks", exact=True).click()
        expect(page.get_by_text("5 of 5 checks passed", exact=False)).to_be_visible(timeout=90000)
        stage(5)
        check([0, 0, 1, 0], True)
        expect(page.locator(".stage-check [role=status]")).to_contain_text("0 of 4")
        check([2, 1, 0, 2], True)
        stage(7)
        page.get_by_role("button", name="Finish lesson", exact=True).click()
        expect(page.get_by_text("Lesson completed. Your progress is saved.")).to_be_visible()
        page.get_by_role("link", name="All technique lessons").click()
        page.get_by_role("link", name="Review lesson: Recursion", exact=True).click()
        stage(5)
        check([2, 1, 0, 2], True)
        stage(6)
        page.get_by_role("link", name="Factorial", exact=True).click()
        page.get_by_label("Language", exact=True).select_option("python")
        write_code("def solve(value): return 0")
        page.get_by_role("button", name="Submit code", exact=True).click()
        expect(page.get_by_text("Wrong answer", exact=True).first).to_be_visible(timeout=90000)
        page.get_by_role("button", name="AI tutor", exact=True).first.click()
        # Verify the visible hint and revision flow with a controlled provider response.
        page.route("**/prep-api/tutor/hint", lambda route: route.fulfill(json={"hint": "What factor does each smaller call leave for its caller?"}))
        page.get_by_role("button", name="Get a hint").click()
        expect(page.get_by_text("What factor does each smaller call leave for its caller?")).to_be_visible()
        write_code("from math import factorial as solve")
        page.get_by_role("button", name="Submit code", exact=True).click()
        expect(page.get_by_text("Accepted", exact=True).first).to_be_visible(timeout=90000)
        page.get_by_role("link", name="Dashboard", exact=True).click()
        expect(page.locator("dl div").filter(has_text="Problems solved").locator("dd")).to_have_text("1")
        assert not errors, errors
        browser.close()
    print("PASS Learn browser navigation, 30 practice destinations, saved completion, both themes and widths", flush=True)
