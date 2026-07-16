"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

const WebcamStageContext = createContext(null);

const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
const VIDEO = { width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { max: 15 } };

export function Tile({ stream, label, isSelf, muted }) {
  return (
    <div className="relative overflow-hidden rounded-lg" style={{ background: "#000", aspectRatio: "4/3" }}>
      {stream && stream.getVideoTracks().some((t) => t.enabled) ? (
        <video
          autoPlay
          playsInline
          muted={isSelf || muted}
          ref={(el) => { if (el && el.srcObject !== stream) el.srcObject = stream; }}
          className="h-full w-full object-cover"
          style={isSelf ? { transform: "scaleX(-1)" } : undefined}
        />
      ) : (
        <>
          {stream && !isSelf && <video autoPlay playsInline ref={(el) => { if (el && el.srcObject !== stream) el.srcObject = stream; }} className="hidden" />}
          <div className="grid h-full w-full place-items-center" style={{ color: "var(--brand)" }}><span className="text-xs font-bold">VOICE</span></div>
        </>
      )}
      <span className="absolute bottom-1 left-1 max-w-[90%] truncate rounded px-1 py-0.5 text-[9px] font-bold" style={{ background: "rgba(0,0,0,.7)", color: "#fff" }}>
        {isSelf ? "You" : label}
      </span>
    </div>
  );
}

export function WebcamStageProvider({ socket, partyId, connected, isEmbed, children }) {
  const [onStage, setOnStage] = useState(false);
  const [peers, setPeers] = useState([]);
  const [localStream, setLocalStream] = useState(null);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [hasCam, setHasCam] = useState(false);
  const [stage, setStage] = useState({ count: 0, cap: 8 });
  const [note, setNote] = useState("");
  const pcs = useRef(new Map());
  const localRef = useRef(null);
  const onStageRef = useRef(false);

  useEffect(() => { onStageRef.current = onStage; }, [onStage]);
  useEffect(() => { localRef.current = localStream; }, [localStream]);

  const flash = (m) => { setNote(m); setTimeout(() => setNote(""), 3500); };

  const newPc = (sid, name) => {
    const pc = new RTCPeerConnection(ICE);
    pcs.current.set(sid, pc);
    for (const track of localRef.current?.getTracks() || []) pc.addTrack(track, localRef.current);
    pc.onicecandidate = (e) => { if (e.candidate && socket) socket.emit("rtc:signal", { partyId, to: sid, data: { candidate: e.candidate } }); };
    pc.ontrack = (e) => {
      const stream = e.streams[0];
      setPeers((rows) => rows.some((p) => p.sid === sid)
        ? rows.map((p) => (p.sid === sid ? { ...p, stream } : p))
        : [...rows, { sid, name, stream }]);
    };
    return pc;
  };

  const dropPeer = (sid) => {
    pcs.current.get(sid)?.close();
    pcs.current.delete(sid);
    setPeers((rows) => rows.filter((p) => p.sid !== sid));
  };

  useEffect(() => {
    if (!socket) return;
    const onPeers = async ({ peers: existing }) => {
      setOnStage(true);
      for (const p of existing) {
        setPeers((rows) => rows.some((x) => x.sid === p.sid) ? rows : [...rows, { sid: p.sid, name: p.name, stream: null }]);
        const pc = newPc(p.sid, p.name);
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit("rtc:signal", { partyId, to: p.sid, data: { sdp: pc.localDescription } });
        } catch {}
      }
    };
    const onPeerJoined = ({ sid, name }) => {
      if (!onStageRef.current) return;
      setPeers((rows) => rows.some((x) => x.sid === sid) ? rows : [...rows, { sid, name, stream: null }]);
    };
    const onPeerLeft = ({ sid }) => dropPeer(sid);
    const onSignal = async ({ from, data }) => {
      if (!onStageRef.current) return;
      let pc = pcs.current.get(from);
      try {
        if (data.sdp) {
          if (data.sdp.type === "offer") {
            if (!pc) pc = newPc(from, peersName(from));
            await pc.setRemoteDescription(data.sdp);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("rtc:signal", { partyId, to: from, data: { sdp: pc.localDescription } });
          } else if (pc) {
            await pc.setRemoteDescription(data.sdp);
          }
        } else if (data.candidate && pc) {
          await pc.addIceCandidate(data.candidate);
        }
      } catch {}
    };
    const peersName = (sid) => { let n = "Friend"; setPeers((rows) => { const hit = rows.find((p) => p.sid === sid); if (hit) n = hit.name; return rows; }); return n; };
    const onStageCount = (s) => setStage(s);
    const onStageFull = ({ cap }) => flash(`The stage is full (${cap}) — text chat still works.`);
    socket.on("rtc:peers", onPeers);
    socket.on("rtc:peer-joined", onPeerJoined);
    socket.on("rtc:peer-left", onPeerLeft);
    socket.on("rtc:signal", onSignal);
    socket.on("rtc:stage-count", onStageCount);
    socket.on("rtc:stage-full", onStageFull);
    return () => {
      socket.off("rtc:peers", onPeers);
      socket.off("rtc:peer-joined", onPeerJoined);
      socket.off("rtc:peer-left", onPeerLeft);
      socket.off("rtc:signal", onSignal);
      socket.off("rtc:stage-count", onStageCount);
      socket.off("rtc:stage-full", onStageFull);
    };
  }, [socket, partyId]);

  const leaveStage = () => {
    socket?.emit("rtc:leave-stage", { partyId });
    for (const sid of [...pcs.current.keys()]) dropPeer(sid);
    localRef.current?.getTracks().forEach((t) => t.stop());
    setLocalStream(null);
    setOnStage(false);
    setPeers([]);
  };

  useEffect(() => () => { if (onStageRef.current) leaveStage(); }, []);
  useEffect(() => { if (!connected && onStageRef.current) leaveStage(); }, [connected]);

  const joinStage = async (withVideo) => {
    if (!socket || !connected) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: withVideo ? VIDEO : false, audio: true });
      setLocalStream(stream);
      localRef.current = stream;
      setHasCam(withVideo);
      setCamOn(withVideo);
      setMicOn(true);
      socket.emit("rtc:join-stage", { partyId });
    } catch (e) {
      flash(e?.name === "NotAllowedError" ? "Camera/mic permission was denied." : "Couldn't start your camera or mic.");
    }
  };

  const toggle = (kind) => {
    const tracks = kind === "cam" ? localRef.current?.getVideoTracks() : localRef.current?.getAudioTracks();
    if (!tracks?.length) return;
    const next = !(kind === "cam" ? camOn : micOn);
    tracks.forEach((t) => { t.enabled = next; });
    (kind === "cam" ? setCamOn : setMicOn)(next);
    setLocalStream((s) => s);
  };

  const ctx = {
    onStage, peers, localStream, camOn, micOn, hasCam, stage, note,
    joinStage, leaveStage, toggle, flash,
    socket, partyId, connected, isEmbed,
  };

  return <WebcamStageContext.Provider value={ctx}>{children}</WebcamStageContext.Provider>;
}

export function useWebcamStage() {
  return useContext(WebcamStageContext);
}
