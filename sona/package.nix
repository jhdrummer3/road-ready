# Road Ready: an accessible car and truck driving game. The game is a web
# page; the road-ready program serves it and opens it in Firefox, where
# Linda reads it. spd-say speaks the launcher's few messages.
{ lib, stdenv, python3, firefox, speechd-minimal, makeWrapper }:

stdenv.mkDerivation {
  pname = "road-ready";
  version = "1.1";
  src = ./..;

  nativeBuildInputs = [ makeWrapper ];

  installPhase = ''
    runHook preInstall
    mkdir -p $out/share/road-ready
    cp -r web $out/share/road-ready/web
    install -Dm755 sona/road-ready $out/bin/road-ready
    substituteInPlace $out/bin/road-ready \
      --replace-fail "#!/usr/bin/env python3" "#!${python3}/bin/python3"
    install -Dm644 sona/road-ready.desktop $out/share/applications/road-ready.desktop
    install -Dm644 web/icons/icon-512.png $out/share/icons/hicolor/512x512/apps/road-ready.png
    runHook postInstall
  '';

  postFixup = ''
    wrapProgram $out/bin/road-ready \
      --suffix PATH : ${lib.makeBinPath [ firefox speechd-minimal ]}
  '';

  meta = {
    description = "Accessible car and truck driving game with a story, licenses and achievements";
    homepage = "https://github.com/jhdrummer3/road-ready";
    mainProgram = "road-ready";
    license = lib.licenses.gpl3Plus;
    platforms = lib.platforms.linux;
  };
}
