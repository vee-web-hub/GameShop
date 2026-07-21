import { useEffect } from "react";

export default function useGameSync(reload) {
  useEffect(() => {
    const stream = new EventSource(
      "http://localhost:5000/api/games/stream"
    );

    stream.onmessage = () => {
      reload();
    };

    stream.onerror = () => {
      console.log("Game sync disconnected");
      stream.close();
    };

    return () => {
      stream.close();
    };
  }, [reload]);
}
