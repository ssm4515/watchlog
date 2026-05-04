
import { useState, useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

const CONTENT_TYPES = [
  "게임",
  "영화",
  "드라마",
  "애니메이션",
  "만화",
  "웹툰",
  "책",
];

const TYPE_COLORS = {
  게임: "#ff6666",
  영화: "#66b3ff",
  드라마: "#66ff99",
  애니메이션: "#ffcc66",
  만화: "#a1887f",
  웹툰: "#ba68c8",
  책: "#ae90a9",
};

const TYPE_ICONS = {
  게임: "🎮",
  영화: "🎬",
  드라마: "📺",
  애니메이션: "🎞",
  만화: "📖",
  웹툰: "📱",
  책: "📚",
};

export default function WatchLogApp() {

// 이벤트 상태 (로컬 저장 포함)
const [events, setEvents] = useState(()=> {
        const saved = localStorage.getItem("watchlog-events");
        return saved
            ? JSON.parse(saved).map(event => ({
                ...event,
                backgroundColor: TYPE_COLORS[event.type],
                textColor: "#000000",
              }))
            : [
                {
                    id: "1",
                    title: `${TYPE_ICONS["영화"]} 기생충`,
                    date: "2025-12-10",
                    type: "영화",
                    backgroundColor: TYPE_COLORS["영화"],
                },
            ];    
});

//로컬 저장
useEffect(() => {
  localStorage.setItem("watchlog-events", JSON.stringify(events));
}, [events]);

// 위시리스트 상태 (로컬 저장 포함)
const [wishlist, setWishlist] = useState(() => {
  const saved = localStorage.getItem("watchlog-wishlist");
  return saved ? JSON.parse(saved) : [];
});

useEffect(() => {
  localStorage.setItem("watchlog-wishlist", JSON.stringify(wishlist));
}, [wishlist]);

// 위시리스트 입력 상태
const [wishlistTitle, setWishlistTitle] = useState("");
const [wishlistType, setWishlistType] = useState("영화");

// 위시리스트 항목별 임시 날짜 입력 상태 (id -> YYYY-MM-DD)
const [wishlistDateInputs, setWishlistDateInputs] = useState({});
const setWishlistDate = (id, val) => setWishlistDateInputs(prev => ({ ...prev, [id]: val }));

// 캘린더 필터 (전체/영화/게임 등)
 const [filter, setFilter] = useState("전체");  

 //날짜 클릭 모달
 const [addDate, setAddDate] = useState(null);

//모달 입력값 설정
const [title, setTitle] = useState("");
const [selectedType, setSelectedType] = useState("영화");
const [review, setReview] = useState("");
const [rating, setRating] = useState(0);

// 장르별 평점 분포 접기/펼치기 상태
const [expandedGenres, setExpandedGenres] = useState(() => {
  const initial = {};
  CONTENT_TYPES.forEach(type => {
    initial[type] = false; // 기본적으로 접힘
  });
  return initial;
});

const [selectedRatingList, setSelectedRatingList] = useState(null);

const getRatingRangeEvents = (type, range) => {
  const predicate = (rating) => {
    if (range === "1점") return rating <= 1.5;
    if (range === "2점") return rating > 1.5 && rating <= 2.5;
    if (range === "3점") return rating > 2.5 && rating <= 3.5;
    if (range === "4점") return rating > 3.5 && rating <= 4.5;
    return rating > 4.5;
  };

  return events.filter((e) => e.type === type && e.rating && predicate(e.rating));
};

const handleOpenRatingList = (type, range) => {
  setSelectedRatingList({ type, range });
};

const handleCloseRatingList = () => setSelectedRatingList(null);

const selectedRatingEvents = selectedRatingList
  ? getRatingRangeEvents(selectedRatingList.type, selectedRatingList.range)
  : [];

//저장 버튼 활성화
const handleSave = () => {
    if (!title.trim()) {
        alert("작품명을 입력하세요");
        return;
    }



const newEvent = {
    id: String(Date.now()),
    title: rating
        ? `[★${rating.toFixed(1)}] ${TYPE_ICONS[selectedType]} ${title}`
        : `${TYPE_ICONS[selectedType]} ${title}`,
    date: addDate,
    type: selectedType,
    review: review,
    rating: rating,
    backgroundColor: TYPE_COLORS[selectedType],
    textColor: "#000000",
};

    setEvents([...events, newEvent]);
    setAddDate(null);
    setRating(0);
  };
    
// 내용 상세 보기
const [viewEvent, setViewEvent] = useState(null);

//수정 버튼 추가
const [isEditing, setIsEditing] = useState(false);
const [editTitle, setEditTitle] = useState("");
const [editReview, setEditReview] = useState("");
const [editRating, setEditRating] = useState(0);

//캘린더 현재 달 기준 인식
const [currentDate, setCurrentDate] = useState(new Date()); // 현재 달 기준

// 이번 달 요약 계산 (캘린더에서 보는 달 기준)
const getMonthCount = (type) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0~11 → 1~12
  return events.filter((e) => {
    const eventDate = new Date(e.date +"T12:00");
    return e.type === type && eventDate.getFullYear() === year && eventDate.getMonth() === month;
  }).length;
};

const getYearlySummary = () => {
  const map = {};
  events.forEach((e) => {
    if (!e.date) return;
    const y = new Date(e.date + "T12:00").getFullYear();
    map[y] = map[y] || { total: 0 };
    map[y].total += 1;
    map[y][e.type] = (map[y][e.type] || 0) + 1;
  });
  const years = Object.keys(map).sort((a, b) => b - a);
  return years.map((year) => ({ year, ...map[year] }));
};

// 평점 구간 계산 함수
const getRatingDistribution = (type) => {
  const dist = {
    "1점": 0,
    "2점": 0,
    "3점": 0,
    "4점": 0,
    "5점": 0,
  };

  events.forEach((e) => {
    if (e.type !== type || !e.rating) return;

    if (e.rating <= 1.5) dist["1점"] += 1;
    else if (e.rating <= 2.5) dist["2점"] += 1;
    else if (e.rating <= 3.5) dist["3점"] += 1;
    else if (e.rating <= 4.5) dist["4점"] += 1;
    else dist["5점"] += 1;
  });

  return dist;
};

  return (
    
    <div style={{ padding: 20, background: 'linear-gradient(to bottom, #998642, #846c2e)', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ textAlign: 'center', color: '#604825', marginBottom: 50 }}> <span style={{fontSize: 90,color: '#636e95', textShadow: '-2.5px -2.5px 0 #d7b702, 2.5px -2.5px 0 #d7b702, -2.5px 2.5px 0 #d7b702, 2.5px 2.5px 0 #d7b702'}}>W</span>atch Log </h1>

  
    {/* ===== 필터 드롭다운 ===== */}
    <div style={{ marginBottom: 12, display:"flex", alignItem: "center" }}>
        <strong 
            style={{ 
                fontSize: 20, 
                fontweight: "bold", 
                color: "rgb(255, 255, 255)", 
                marginRight: 20
            }}>
             컨텐츠 장르
        </strong>

     <select
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        style={{ padding: 6}}
     >
        <option value="전체">전체</option>
        {CONTENT_TYPES.map((type) => (
            <option key={type} value={type}>
                {TYPE_ICONS[type]} {type}
            </option>
        ))}
     </select>
     <button
        onClick={() => setFilter("전체")}
        style={{
          marginLeft: 12,
          padding: "6px 10px",
          borderRadius: 8,
          border: "none",
          cursor: "pointer",
          backgroundColor: filter === "위시리스트" ? "#eee" : "#636e95",
          color: filter === "위시리스트" ? "#000" : "#fff",
        }}
     >
        📅 캘린더
     </button>
     <button
        onClick={() => setFilter("위시리스트")}
        style={{
          marginLeft: 8,
          padding: "6px 10px",
          borderRadius: 8,
          border: "none",
          cursor: "pointer",
          backgroundColor: filter === "위시리스트" ? "#636e95" : "#eee",
          color: filter === "위시리스트" ? "#fff" : "#000",
        }}
     >
        📌 위시리스트
     </button> 
    </div>
    
    {/* ===== 월별 요약 카드 ===== */}
    <div style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 12, fontSize: 25 }}>📊 전체 요약</h3>

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {CONTENT_TYPES.map((type) => {
                const count = events.filter((e) => e.type === type).length;
                if (count === 0) return null;

                return (
                    <div
                        key={type}
                        style={{
                            padding: "10px 14px",
                            borderRadius: 12,
                            backgroundColor: "#d8d8d8",
                            border: `5px solid ${TYPE_COLORS[type]}`,
                            color: "#000000",
                            fontSize: 14,
                            fontWeight: "bold",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                        }}
                    >
                        <span style={{ fontSize: 18 }}>{TYPE_ICONS[type]}</span>
                        <strong>{type}</strong>
                        <span>{count}개</span>
                    </div>
                );
            })}
        </div>
    </div>  

    {/* ===== 연도별 요약 ===== */}
    <div style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 12, fontSize: 20 }}>📈 연도별 요약</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(() => {
                const years = getYearlySummary();
                if (years.length === 0) return <div style={{ color: "#666" }}>기록된 항목이 없습니다.</div>;
                return years.map((y) => (
                    <div key={y.year} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <strong style={{ width: 80 }}>{y.year}년</strong>
                        <div style={{ padding: "6px 10px", borderRadius: 8, backgroundColor: "#333", color: "#fff", minWidth: 60 }}>{y.total}개</div>

                        {/* stacked bar */}
                        <div style={{ flex: 1, maxWidth: "80%" }}>
                            <div style={{ height: 35, borderRadius: 8, backgroundColor: "#eee", overflow: "hidden", display: "flex" }}>
                                {CONTENT_TYPES.map((type) => {
                                    const count = y[type] || 0;
                                    if (!count) return null;
                                    const width = (count / y.total) * 100;
                                    return (
                                        <div
                                            key={type}
                                            title={`${type} ${count}개`}
                                            style={{
                                                width: `${width}%`,
                                                backgroundColor: TYPE_COLORS[type],
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                color: "#000000",
                                                fontSize: 14,
                                                fontWeight: "bold",
                                                whiteSpace: "nowrap",
                                                padding: "0 6px",
                                                boxSizing: "border-box",
                                            }}
                                        >
                                            {/* show icon + genre name + count when wide enough */}
                                            {width > 6 ? `${TYPE_ICONS[type]} ${type} ${count}개` : null}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                ));
            })()}
        </div>
    </div>

    <div style={{ marginBottom: 32 }}>
        <h3 style={{ marginBottom: 12, fontSize: 15 }}>📅 이번 달 요약</h3>  
        <div style={{ display: "flex",  gap: 12,   marginBottom: 20,   flexWrap: "wrap", }}>
            {CONTENT_TYPES.map((type) => {
                const count = getMonthCount(type);
                if (count === 0) return null;

                return (
                    <div
                        key={type}
                        style={{
                        padding: "3px 14px",
                        borderRadius: 12,
                        backgroundColor: "#d8d8d8",
                        border: `5px solid ${TYPE_COLORS[type]}`,
                        color: "#000000",
                        fontSize: 14,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        }}
                    >
                        <span style={{ fontSize: 18 }}>{TYPE_ICONS[type]}</span>
                        <strong>{type}</strong>
                        <span>{count}개</span>
                    </div>
                );
            })}
        </div>
    </div>

    {/* ===== 캘린더 ===== */}
  
{filter === "위시리스트" ? (
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ marginBottom: 12, fontSize: 30 }}>📌 위시리스트</h3>
          

          <div style={{ marginBottom: 12, width: "60%", maxWidth: "100%", }}>
            <input
              placeholder="작품명"
              value={wishlistTitle}
              onChange={(e) => setWishlistTitle(e.target.value)}
              style={{ width: "68%", padding: 12, marginRight: 15 }}
            />
            <select
              value={wishlistType}
              onChange={(e) => setWishlistType(e.target.value)}
              style={{ padding: 12, marginRight: 15 }}
            >
              {CONTENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_ICONS[type]} {type}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                if (!wishlistTitle.trim()) return alert("작품명을 입력하세요");
                setWishlist([
                  ...wishlist,
                  { id: String(Date.now()), title: wishlistTitle.trim(), type: wishlistType },
                ]);
                setWishlistTitle("");
              }}
            >
              추가
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {wishlist.length === 0 ? (
              <div style={{ color: "#666" }}>위시리스트가 비어있습니다.</div>
            ) : (
              wishlist.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    backgroundColor: TYPE_COLORS[item.type],
                    color: "#000000",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ fontSize: 20 }}>{TYPE_ICONS[item.type]}</span>
                    <div>
                      <div>
                        <strong>{item.title}</strong>
                      </div>
                      <div style={{ fontSize: 12 }}>{item.type}</div>
                    </div>
                  </div>
                  
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="date"
                      value={wishlistDateInputs[item.id] || ""}
                      onChange={(e) => setWishlistDate(item.id, e.target.value)}
                      style={{ padding: 6, borderRadius: 6, border: "1px solid #ccc" }}
                    />

                    <button
                      onClick={() => {
                        const eventDate = wishlistDateInputs[item.id] || new Date().toISOString().slice(0, 10);
                        const newEv = {
                          id: String(Date.now()),
                          title: `${TYPE_ICONS[item.type]} ${item.title}`,
                          date: eventDate,
                          type: item.type,
                          review: "",
                          rating: 0,
                          backgroundColor: TYPE_COLORS[item.type],
                        };
                        setEvents([...events, newEv]);
                        setWishlist(wishlist.filter((w) => w.id !== item.id));
                        setWishlistDateInputs(prev => { const c = { ...prev }; delete c[item.id]; return c; });
                      }}
                      style={{ marginRight: 8 }}
                    >
                      등록
                    </button>

                    <button
                      onClick={() => {
                        const today = new Date().toISOString().slice(0, 10);
                        const newEv = {
                          id: String(Date.now()),
                          title: `${TYPE_ICONS[item.type]} ${item.title}`,
                          date: today,
                          type: item.type,
                          review: "",
                          rating: 0,
                          backgroundColor: TYPE_COLORS[item.type],
                        };
                        setEvents([...events, newEv]);
                        setWishlist(wishlist.filter((w) => w.id !== item.id));
                        setWishlistDateInputs(prev => { const c = { ...prev }; delete c[item.id]; return c; });
                      }}
                      style={{ marginRight: 8 }}
                    >
                      오늘 등록
                    </button>

                    <button
                      onClick={() => {
                        if (!confirm("위시리스트에서 삭제하시겠습니까?")) return;
                        setWishlist(wishlist.filter((w) => w.id !== item.id));
                        setWishlistDateInputs(prev => { const c = { ...prev }; delete c[item.id]; return c; });
                      }}
                      style={{ backgroundColor: "#f44336", color: "#fff" }}
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div style={{ borderRadius: 20, padding: 16, backgroundColor: "#636e95" }}>
          <FullCalendar
            plugins={[dayGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"

            locale="ko"
            headerToolbar={{
              left: "",
              center: "title",
              right: "today prev,next",
            }}

            titleFormat={{
              year: "numeric",
              month: "long",
            }}

            height="auto"
            dayCellDidMount={(info) => {
              const today = new Date().toISOString().slice(0, 10);
              const cellDate = info.date.toISOString().slice(0, 10);
              info.el.style.backgroundColor = "#a8a88f";
              info.el.style.borderRadius = "10px";
              info.el.style.border = "2px solid rgb(0, 0, 0)";
              if (cellDate === today) {
                info.el.style.backgroundColor = "#ea906a";
                info.el.style.fontWeight = "7000";
              
              }
            }}
            dayHeaderDidMount={(info) => {
              info.el.style.backgroundColor = "#b9b264"; // 요일 헤더 배경색 
              info.el.style.color = "#1f1f1f";
              info.el.style.fontWeight = "700";
            }}
            events={
              filter === "전체"
                ? events
                : events.filter((e) => e.type === filter)
            }
            dateClick={(info) => {
              setAddDate(info.dateStr);
              setTitle("");
              setReview("");
              setSelectedType("영화");
            }}
            eventClick={(info) => setViewEvent(info.event)}
            datesSet={(info) => {
              setCurrentDate(info.view.currentStart);
            }}

          />
        </div>
      )}
      {filter !== "위시리스트" && (
        <>
          {/* ===== 평점 분포 그래프 ===== */}
          <div style={{ marginTop: 30 }}>
  <h3 style={{ marginBottom: 16 }}>⭐ 장르별 평점 분포</h3>

  {CONTENT_TYPES.map((type) => {
    const dist = getRatingDistribution(type);
    const total =
      dist["1점"] +
      dist["2점"] +
      dist["3점"] +
      dist["4점"] +
      dist["5점"];

    if (!total) return null;

    return (
      <div key={type} style={{ marginBottom: 15 }}>
        <div style={{ marginBottom: 5, display: 'flex', alignItems: 'center' }}>
          <div style={{ minWidth: 110, marginRight: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span>{TYPE_ICONS[type]}</span>
            <strong>{type}</strong>
          </div>
          <button
            onClick={() => setExpandedGenres(prev => ({ ...prev, [type]: !prev[type] }))}
            style={{
              padding: '4px 8px',
              border: 'none',
              borderRadius: 4,
              backgroundColor: '#7dbb80',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 12
            }}
          >
            {expandedGenres[type] ? '접기' : '펼치기'}
          </button>
        </div>

        {expandedGenres[type] && (
          <>
            {Object.entries(dist).map(([range, count]) => {
              const width = (count / total) * 100;

              return (
                <div
                  key={range}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: 5,
                  }}
                >
                  {/* 평점 구간 */}
                  <div
                    style={{
                      width: 70,
                      fontWeight: "bold",
                    }}
                  >
                    {range}
                  </div>

                  {/* 카운트 */}
                  <div
                    onClick={() => count > 0 && handleOpenRatingList(type, range)}
                    style={{
                      width: 40,
                      textAlign: "center",
                      fontWeight: "bold",
                      background: "#eeeeee6f",
                      color: "#000000",
                      borderRadius: 10,
                      marginRight: 10,
                      cursor: count ? "pointer" : "default",
                      userSelect: "none",
                    }}
                    title={count ? `${type} ${range} 작품 목록 보기` : undefined}
                  >
                    {count}
                  </div>

                  {/* 그래프 */}
                  <div
                    style={{
                      width: "55%",
                    }}
                  >
                    <div
                      style={{
                        height: 20,
                        background: "#eeeeee6f",
                        borderRadius: 10,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${width}%`,
                          height: "100%",
                          background: TYPE_COLORS[type],
                          transition: "width 0.3s",
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    );
  })}
</div>
        </>
      )}

      {selectedRatingList && (
        <div
          onClick={handleCloseRatingList}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "90%",
              maxWidth: 760,
              background: "#989898",
              padding: 24,
              borderRadius: 16,
              boxShadow: "0 12px 30px rgba(0,0,0,0.2)",
              color: "#1d1d1d",
              maxHeight: "85vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 35}}>
                  {TYPE_ICONS[selectedRatingList.type]} {selectedRatingList.type} {selectedRatingList.range}
                </h3>
                <div style={{ marginTop: 4, color: "#000000" }}>
                  총 {selectedRatingEvents.length}개 작품
                </div>
              </div>
              <button
                onClick={handleCloseRatingList}
                style={{
                  padding: "8px 14px",
                  border: "none",
                  borderRadius: 8,
                  cursor: "pointer",
                  backgroundColor: "#7dbb80",
                  color: "#fff",
                }}
              >
                닫기
              </button>
            </div>

            {selectedRatingEvents.length === 0 ? (
              <div style={{ color: "#666" }}>해당 구간에 등록된 작품이 없습니다.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {selectedRatingEvents.map((event) => (
                  <div
                    key={event.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      backgroundColor: "#ffffff",
                      border: "1px solid #ddd",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                      <strong style={{ fontSize: 16 }}>{event.title}</strong>
                      <span style={{ color: "#777" }}>{event.date}</span>
                    </div>
                    <div style={{ color: "#555" }}>
                      별점: {event.rating ? event.rating.toFixed(1) : "-"}
                    </div>
                    {event.review && (
                      <div style={{ color: "#444" }}>
                        {event.review}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    {/* ===== 등록 모달 ===== */}
    {addDate && (
        <div
            onClick={() => setAddDate(null)}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0, 0, 0, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: "#8d8a8aff",
                    padding: 30,
                    borderRadius: 12,
                    width: 800,
                }}
            >
                <h3 style={{fontSize: 30, color: "#000000ff", marginTop: 5, marginBottom: 12 }}>즐긴 작품 추가</h3>

                <p style={{ fontSize: 14, marginBottom: 12 }}>
                    선택한 날짜: <strong>{addDate}</strong>
                </p>
                <input
                    placeholder="작품명"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{ width: "90%", marginLeft: 25, marginBottom: 20, padding: 12 }}
                />
                <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    style={{ width: "50%", marginLeft: 25, marginBottom: 20, padding: 10 }}
                >
                    {CONTENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                        {TYPE_ICONS[type]} {type}
                        </option>
                    ))}
                </select>
                <textarea
                    placeholder="한줄평"
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    rows={10}
                    style={{ width: "92%", marginLeft: 25, marginBottom: 20, padding: 6 }}
                />
                <div style={{ marginLeft: 25, marginBottom: 20 }}>
                    <strong style={{ fontSize: 25}}>별점</strong>
                    <div style={{ fontSize: 44, lineheight: 1}}>
                        {[1, 2, 3, 4, 5].map((star) => {
                            const full = rating >= star;
                            const half = rating >= star -0.5 && rating < star;
                            return (
                                <span
                                    key={star}
                                    style={{ 
                                        position: "relative", 
                                        cursor: "pointer",
                                        display: "inline-block",
                                        width: 44,
                                    }}
                                >
                                    {/*왼쪽 반칸 */}    
                                    <span
                                        onClick={() => setRating(star - 0.5)}
                                        style={{
                                            position: "absolute",
                                            left: 0,
                                            width: "50%",
                                            overflow: "hidden",
                                            color: half || full ? "#ffc107" : "#ccc",
                                        }}
                                    >
                                        ★
                                    </span>

                                    {/* 오른쪽 반칸 */}
                                    <span
                                        onClick={() => setRating(star)}
                                        style={{
                                            color: full ? "#ffc107" : "#ccc",
                                        }}
                                    >
                                        ★
                                    </span>
                                </span>
                            );
                        })}
                    </div>
                </div>

                <button onClick={handleSave} 
                        style={{ marginLeft: 620, marginRight: 10 }}>
                    저장
                </button>
                <button 
                    onClick={() =>  {
                        setAddDate(null);
                        setTitle("");
                        setReview("");
                    }}  
                >
                    닫기
                </button>
            </div>
        </div>
    )}

    {/* ===== 내용 상세 보기 ===== */}
    {viewEvent && (
        <div
            onClick={() => setViewEvent(null)} // 배경 클릭 시 닫기
            style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            }}
        >
        <div
            onClick={(e) => e.stopPropagation()} // 모달 안쪽 클릭 시 배경 닫기 방지
            style={{
            background: "#8d8a8aff",
            padding: 30,
            borderRadius: 12,
            width: 800,
            }}
        >
        <h3 style={{ marginTop: 5, marginBottom: 30 }}>{viewEvent.title}</h3>

        {isEditing ? (
            
            // 수정 모드
            <>
                <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    style={{ width: "100%", marginBottom: 8, padding: 6 }}
                />
                <textarea
                    value={editReview}
                    onChange={(e) => setEditReview(e.target.value)}
                    rows={5}
                    style={{ width: "100%", marginBottom: 12, padding: 6 }}
                />
                <div style={{ fontSize: 44, lineHeight: 1, marginBottom: 16 }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                        <span
                            key={star}
                            style={{
                                position: "relative",
                                cursor: "pointer",
                                width: 44,
                                display: "inline-block",
                            }}
                        >
                            {/* 왼쪽 반칸 */}
                            <span
                                onClick={() => setEditRating(star - 0.5)}
                                style={{
                                    position: "absolute",
                                    left: 0,
                                    width: "50%",
                                    height: "100%",
                                    zIndex: 1,
                                }}
                            />
                            {/* 오른쪽 반칸 */}
                            <span
                                onClick={() => setEditRating(star)}
                                style={{
                                    position: "absolute",
                                    right: 0,
                                    width: "50%",
                                    height: "100%",
                                    zIndex: 1,
                                }}
                            />

                            {editRating >= star ? (
                                <span style={{ color: "#ffc107" }}>★</span>
                            ) : editRating >= star - 0.5 ? (
                                <span style={{ color: "#ccc", position: "relative" }}>
                                    ★
                                    <span
                                        style={{
                                            position: "absolute",
                                            left: 0,
                                            width: "50%",
                                            overflow: "hidden",
                                            color: "#ffc107",
                                        }}
                                    >
                                        ★
                                    </span>
                                </span>
                            ) : (
                                <span style={{ color: "#ccc" }}>★</span>
                            )}
                        </span>
                    ))}
                </div>

                <button
                    onClick={() => {
                        if (!editTitle.trim()) return alert("제목을 입력하세요");
                        // 이벤트 상태 업데이트
                        const updatedEvents = events.map((e) =>
                            e.id === viewEvent.id
                                ? {
                                    ...e,
                                    title: editRating
                                        ? `[★${editRating.toFixed(1)}] ${TYPE_ICONS[e.type]} ${editTitle}`
                                        : `${TYPE_ICONS[e.type]} ${editTitle}`,
                                    rating: editRating, // extendedProps 대신 type 사용
                                    review: editReview,
                                                                    }
                            : e
                        );

                        setEvents(updatedEvents);

                        // 수정 후 모달 닫기
                        setViewEvent(null);
                        setIsEditing(false);
                    }}
                    style={{ marginRight: 8 }}
                >
                    저장
                </button>
                <button onClick={() => setIsEditing(false)} 
                        style={{ marginRight: 8 }}>
                            취소
                </button>
                
            </>
        ) : (
            // 보기 모드
            <>
                <p style={{ fontSize: 13, marginBottom: 20, color: "#ffffffff" }}>
                    {viewEvent.extendedProps.type} · {viewEvent.startStr}
                </p>
                {(() => {
                    const rating = viewEvent.extendedProps.rating || 0;

                    return (
                        <>
                            <div style={{ fontSize: 36, lineHeight: 1 }}>
                                {[1, 2, 3, 4, 5].map((star) => {
                                    if (rating >= star)
                                        return <span key={star} style={{ color: "#ffc107" }}>★</span>;
                                    if (rating >= star - 0.5)
                                        return (
                                            <span key={star} style={{ position: "relative", color: "#ccc" }}>
                                                ★
                                                <span
                                                    style={{
                                                        position: "absolute",
                                                        left: 0,
                                                        width: "50%",
                                                        overflow: "hidden",
                                                        color: "#ffc107",
                                                    }}
                                                >
                                                    ★
                                                </span>
                                            </span>
                                        );
                                    return <span key={star} style={{ color: "#ccc" }}>★</span>;
                                })}
                            </div>
                        </>
                    );
                })()}

                {viewEvent.extendedProps.review && (
                    <div style={{ marginTop: 20, marginBottom: 16 }}>
                        <strong style={{ fontSize: 15 }}>한줄평</strong>
                        <p style={{ marginBottom: 40, fontSize: 14, whiteSpace: "pre-line" }}>
                            {viewEvent.extendedProps.review}
                        </p>
                    </div>
                )}
            <button
                onClick={() => {
                    setIsEditing(true);
                    setEditTitle(
                        viewEvent.title
                            .replace(/^\[★[\d.]+\]\s*/, "")
                            .replace(/^[^\w가-힣]+ /, "")
                    );
                    setEditReview(viewEvent.extendedProps.review || "");
                    setEditRating(viewEvent.extendedProps.rating || 0);
                }}
                style={{ marginRight: 8 }}
            >
                ✏️ 수정
            </button>
            <button onClick={() => setViewEvent(null)}>닫기</button>

            <button
                onClick={() => {
                    if (!confirm("정말 삭제하시겠습니까?")) return;
                    const filteredEvents = events.filter((e) => e.id !== viewEvent.id);
                    setEvents(filteredEvents);
                    setViewEvent(null);
                    setIsEditing(false);
                }}
                style={{ marginLeft: 545, backgroundColor: "#f44336", color: "#fff" }}
            >
                삭제
            </button>
        </>
        )}
    </div>
    </div>
    )}
    </div>
  );
}