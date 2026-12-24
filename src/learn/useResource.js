import { useEffect, useState } from "react";

export default function useResource(read) {
    const [result, setResult] = useState({ status: "loading" });
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        read(controller.signal).then(data => {
            if (!controller.signal.aborted) setResult({ status: "ready", data });
        }).catch(() => {
            if (!controller.signal.aborted) setResult({ status: "error" });
        });
        return () => controller.abort();
    }, [attempt, read]);
    return { ...result, retry() { setResult({ status: "loading" }); setAttempt(value => value + 1); } };
}
