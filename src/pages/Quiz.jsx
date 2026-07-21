import { useState } from "react";
import { QUIZ_QUESTIONS, QUIZ_RESULTS } from "../data/quizData.js";
import RadarChart from "../components/RadarChart";

export default function QuizPage({ onFinish, setPage, onView, games }) {
  const [step, setStep] = useState("start");
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [scores, setScores] = useState({});


  function next() {
    if (selected === null) return;

    const newAnswers = [...answers, selected];

    if (qi < QUIZ_QUESTIONS.length - 1) {
      setAnswers(newAnswers);
      setQi(qi + 1);
      setSelected(null);
    } else {

      const scoreResult = {
        Action: 0,
        RPG: 0,
        Strategy: 0,
        Indie: 0,
        Story: 0,
        Horror: 0,
      };


      newAnswers.forEach((ans, i) => {
        const selectedMap = QUIZ_QUESTIONS[i].map[ans];

        Object.entries(selectedMap).forEach(
          ([genre, point]) => {
            scoreResult[genre] += point;
          }
        );
      });


      const bestGenre = Object.keys(scoreResult).reduce(
        (a, b) =>
          scoreResult[a] > scoreResult[b] ? a : b
      );


      const r = {
        ...QUIZ_RESULTS[bestGenre],
        genre: bestGenre,
        scores: scoreResult,
      };


      setScores(scoreResult);
      setResult(r);

      onFinish(r);
      setStep("result");
    }
  }


  function goBack() {
    setQi(qi - 1);
    setSelected(answers[qi - 1]);
    setAnswers((a) => a.slice(0, -1));
  }


  function restart() {
    setStep("start");
    setQi(0);
    setAnswers([]);
    setSelected(null);
    setResult(null);
    setScores({});
  }



  /* START */
  if (step === "start") {
    return (
      <div className="quiz-wrapper">
        <div className="quiz-card">

          <div className="quiz-start-icon">
            🎮
          </div>

          <div className="quiz-title">
            ค้นหาสไตล์การเล่นของคุณ
          </div>

          <div className="quiz-sub">
            ตอบคำถาม 15 ข้อ เพื่อค้นหาแนวเกมที่เหมาะกับสไตล์ของคุณ
          </div>


          <button
            className="btn btn-primary"
            onClick={() => setStep("quiz")}
          >
            เริ่มแบบทดสอบ →
          </button>

        </div>
      </div>
    );
  }



  /* QUESTIONS */
  if (step === "quiz") {

    const q = QUIZ_QUESTIONS[qi];

    const progress =
      ((qi + 1) / QUIZ_QUESTIONS.length) * 100;


    return (
      <div className="quiz-wrapper">
        <div className="quiz-card">


          <div
            style={{
              fontSize: 12,
              color: "var(--muted)",
              marginBottom: 8
            }}
          >
            คำถาม {qi + 1} จาก {QUIZ_QUESTIONS.length}
          </div>


          <div className="quiz-progress">
            <div
              className="quiz-progress-bar"
              style={{
                width: `${progress}%`
              }}
            />
          </div>


          <div className="quiz-q">
            {q.q}
          </div>


          <div className="quiz-options">

            {q.options.map((opt, i) => (

              <div
                key={i}
                className={
                  `quiz-option ${
                    selected === i
                      ? "selected"
                      : ""
                  }`
                }

                onClick={() =>
                  setSelected(i)
                }
              >
                {opt}
              </div>

            ))}

          </div>



          <div
            style={{
              display:"flex",
              justifyContent:"space-between"
            }}
          >

            {
              qi > 0 ? (

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={goBack}
                >
                  ← ย้อนกลับ
                </button>

              ) : (
                <div />
              )
            }



            <button
              className="btn btn-primary btn-sm"
              onClick={next}
              style={{
                opacity:
                  selected === null
                    ? 0.4
                    : 1
              }}
            >

              {
                qi === QUIZ_QUESTIONS.length - 1
                  ? "ดูผล →"
                  : "ถัดไป →"
              }

            </button>


          </div>

        </div>
      </div>
    );
  }




  /* RESULT */
  if (step === "result" && result) {

   // เอา Top 3 ที่ rating สูงสุดใน genre นี้ ถ้าทุกเกมยังไม่มี rating เลย
   // (ทุกตัวเป็น 0 หมด) ให้สุ่มมา 3 เกมแทน แทนที่จะโชว์ทุกเกมใน genre
   const matchingGames = games.filter(
  (g) =>
    g.genre?.toLowerCase().includes(result.genre.toLowerCase())
);

const ratedGames = matchingGames.filter(
  (g) => Number(g.reviewCount) > 0
);

const unratedGames = matchingGames.filter(
  (g) => Number(g.reviewCount) === 0
);

const sortedRatedGames = [...ratedGames].sort((a, b) => {
  const ratingDiff = Number(b.rating) - Number(a.rating);

  if (ratingDiff !== 0) {
    return ratingDiff;
  }

  return Number(b.reviewCount) - Number(a.reviewCount);
});

const recGames =
  sortedRatedGames.length >= 4
    ? sortedRatedGames.slice(0, 4)
    : [
        ...sortedRatedGames,
        ...[...unratedGames]
          .sort(() => Math.random() - 0.5)
          .slice(0, 4 - sortedRatedGames.length),
      ];
    return (

      <div className="quiz-wrapper">

        <div className="quiz-card">


          <div className="quiz-result-badge">
            ประเภทผู้เล่นของคุณ
          </div>


          <div className="quiz-result-title">
            {result.type}
          </div>


          <div className="quiz-result-sub">
            {result.desc}
          </div>
          <RadarChart scores={result.scores}/>


          <div
            style={{
              fontSize:12,
              color:"var(--muted)",
              marginBottom:16
            }}
          >

            คะแนนของคุณ

            {
              Object.entries(result.scores)
              .sort((a,b)=>b[1]-a[1])
              .map(([key,value])=>(

                <div key={key}>
                  {key}: {value}
                </div>

              ))
            }

          </div>




          <div
            style={{
              fontSize:13,
              color:"var(--muted)",
              marginBottom:12,
              fontWeight:600,
              textTransform:"uppercase",
              letterSpacing:1
            }}
          >
            Recommended Games
          </div>



          <div className="quiz-recs">

            {
              recGames.map((g)=>(

                <div
                  key={g.id}
                  className="quiz-rec"
                  onClick={() => onView(g)}
                >

                  <div className="quiz-rec-emoji">
                    {g.emoji}
                  </div>


                  <div>

                    <div className="quiz-rec-title">
                      {g.title}
                    </div>


                    <div className="quiz-rec-genre">
                      {g.genre} · ฿{g.price}
                    </div>

                  </div>



                  <div
                    style={{
                      marginLeft:"auto",
                      color:"var(--muted)",
                      fontSize:12
                    }}
                  >
                    ดูรายละเอียด →
                  </div>


                </div>

              ))
            }

          </div>



          <button
            className="btn btn-secondary btn-full"
            style={{
              marginTop:24
            }}
            onClick={restart}
          >
            ทำแบบทดสอบใหม่
          </button>



        </div>

      </div>

    );
  }


  return null;
}