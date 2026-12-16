import { useEffect, useState } from "react";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { Outlet, useLocation, useNavigate, useParams } from "react-router";
import useFetch from "./common/utils/useFetch";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import MenuIcon from "@mui/icons-material/Menu";
import { ThemeProvider } from "@emotion/react";
import { metalTheme, woodTheme } from "./assets/themes";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import AlertWrapper from "./common/components/AlertWrapper";
import Container from "@mui/material/Container";
import Box from "@mui/material/Box";

function App() {
  const [header, setHeader] = useState("");
  const [theme, setTheme] = useState(woodTheme);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [user, setUser] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const {
    response: session,
    loading: sessionLoading,
    runFetch: checkMe,
    error: sessionError,
    setError: setSessionError,
  } = useFetch("me");

  const navigate = useNavigate();
  const location = useLocation();
  const { projectId, taskId, toolId } = useParams();

  useEffect(() => {
    if (session) {
      setUser(session.username);
    }
  }, [session]);

  useEffect(() => {
    if (alerts.length === 0) return;
    const intervalId = setInterval(() => {
      setAlerts((prevState) =>
        prevState
          .map((alert) => ({
            ...alert,
            timeRemaining: alert.timeRemaining - 1,
          }))
          .filter((alert) => alert.timeRemaining > 0),
      );
    }, 1000);

    return () => clearInterval(intervalId);
  }, [alerts.length]);

  useEffect(() => {
    if (sessionError) {
      setUser(null);
      localStorage.removeItem("token");
      navigate("/");
      setSessionError(null);
    }
  }, [sessionError]);

  function returnToParentButton() {
    let button;
    if (taskId) {
      button = (
        <Button
          sx={{ alignSelf: "right" }}
          variant="contained"
          onClick={() => navigate(`/projects/${projectId}`)}
        >
          Return to Project
        </Button>
      );
    } else if (toolId) {
      let prevText = "Dashboard";
      if (location.state?.prevLocation.includes("task")) {
        prevText = "Task";
      }
      button = (
        <Button
          sx={{
            alignSelf: "right",
            textAlign: "right",
            alignContent: "right",
            alignItems: "right",
            flexGrow: 1,
          }}
          variant="contained"
          onClick={() => navigate(location.state?.prevLocation || "projects")}
        >
          Return to {prevText}
        </Button>
      );
    } else if (projectId) {
      button = (
        <Button
          sx={{ alignSelf: "right" }}
          variant="contained"
          onClick={() => navigate("/projects")}
        >
          Return to Dashboard
        </Button>
      );
    }
    return <Grid size={button ? "auto" : "grow"}>{button || <></>}</Grid>;
  }

  function closeMenu() {
    setMenuAnchor(null);
  }

  return (
    <ThemeProvider theme={theme}>
      <Container
      maxWidth={"fixed"}
        sx={{
          bgcolor: theme.palette.background.default,
          height: "100dvh",
          padding: "0 !important",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <AppBar position="static">
          <Toolbar>
            <IconButton
              onClick={(e) => setMenuAnchor(e.currentTarget)}
              color={"inherit"}
            >
              <MenuIcon />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={Boolean(menuAnchor)}
              onClose={closeMenu}
            >
              <MenuItem
                onClick={() => {
                  closeMenu();
                  setTheme(woodTheme);
                }}
              >
                Use Wood Theme
              </MenuItem>
              <MenuItem
                onClick={() => {
                  closeMenu();
                  setTheme(metalTheme);
                }}
              >
                Use Metal Theme
              </MenuItem>
            </Menu>
            <Typography variant="h3" sx={{ flexGrow: 1 }}>
              DIY Tracker
            </Typography>
            {user ? (
              <Button
                variant="contained"
                color="secondary"
                onClick={() => {
                  localStorage.removeItem("token");
                  setUser(null);
                  navigate("/");
                }}
              >
                Logout
              </Button>
            ) : (
              <></>
            )}
          </Toolbar>
        </AppBar>

        <Box sx={{ padding: ".5rem", overflow: "scroll", flexGrow: 1 }}>
          <Grid
            container
            sx={{ alignItems: "center", justifyContent: "center" }}
          >
            <Grid size={"grow"} />
            <Grid size={{ md: 9, xs: 12 }}>
              <Typography
                variant="h3"
                sx={{ flexGrow: 1, textAlign: "center" }}
              >
                {header}
              </Typography>
            </Grid>
            {returnToParentButton()}
          </Grid>
          {alerts.map((alert) => (
            <AlertWrapper
              key={"alert-" + alert.id}
              severity={alert.severity}
              message={alert.message}
            />
          ))}
          <Outlet
            context={{
              setUser,
              user,
              sessionLoading,
              session,
              checkMe,
              setHeader,
              setAlerts,
            }}
          />
        </Box>
        <Box
          sx={(theme) => ({
            width: "100%",
            backgroundColor: theme.palette.primary.main,
            borderTop:"1px solid black"
          })}
        >
          <Typography
            align="center"
            variant="h6"
            sx={(theme) => ({
              color: theme.palette.getContrastText(theme.palette.primary.main),
            })}
          >
            &copy; 2026 Nathan Baggs
          </Typography>
        </Box>
      </Container>
    </ThemeProvider>
  );
}

export default App;
